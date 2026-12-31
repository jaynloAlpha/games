//! LAN-only matchmaking and input clock shared by Clay Play and the portable launcher.
use axum::{
    extract::{
        ws::{Message, WebSocket, WebSocketUpgrade},
        ConnectInfo, Path, Query, State,
    },
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Redirect, Response},
    routing::get,
    Router,
};
use qrcode::{Color, QrCode};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::{
    collections::HashMap,
    net::{IpAddr, Ipv4Addr, SocketAddr},
    sync::{Arc, Mutex},
};
use tokio::{
    sync::mpsc,
    time::{self, Duration, Instant},
};

pub fn local(ip: IpAddr) -> bool {
    ip.is_loopback() || matches!(ip, IpAddr::V4(v) if v.is_private())
}

fn interfaces(listen: SocketAddr) -> Vec<Ipv4Addr> {
    let mut found = Vec::new();
    for interface in if_addrs::get_if_addrs().unwrap_or_default() {
        let IpAddr::V4(ip) = interface.ip() else {
            continue;
        };
        if !ip.is_private() || !(listen.ip().is_unspecified() || listen.ip() == ip) {
            continue;
        }
        let name = interface.name.to_lowercase();
        let virtual_net = [
            "virtual",
            "vethernet",
            "docker",
            "vmware",
            "vbox",
            "vpn",
            "tailscale",
            "wsl",
        ]
        .iter()
        .any(|part| name.contains(part));
        found.push((virtual_net, ip));
    }
    found.sort();
    found.dedup_by_key(|pair| pair.1);
    found.into_iter().map(|pair| pair.1).collect()
}

struct Lobby {
    listen: SocketAddr,
    rooms: Mutex<HashMap<u16, mpsc::Sender<WebSocket>>>,
}

pub fn router(listen: SocketAddr) -> Router {
    Router::new()
        .route("/cat/{code}", get(invite))
        .route("/api/cat-duel/ws", get(open))
        .with_state(Arc::new(Lobby {
            listen,
            rooms: Mutex::default(),
        }))
}

async fn invite(Path(code): Path<u16>) -> Redirect {
    Redirect::temporary(&format!("/games/cat-duel/index.html#join={code}"))
}

#[derive(Deserialize)]
struct Ticket {
    room: Option<u16>,
}

async fn open(
    State(lobby): State<Arc<Lobby>>,
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    Query(ticket): Query<Ticket>,
    headers: HeaderMap,
    ws: WebSocketUpgrade,
) -> Result<Response, StatusCode> {
    // Accept browser sessions on this machine's actual LAN addresses only.
    let host = headers
        .get(header::HOST)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let origin = headers
        .get(header::ORIGIN)
        .and_then(|v| v.to_str().ok())
        .unwrap_or("");
    let port = lobby.listen.port();
    let authority = |ip: &str| {
        if port == 80 {
            ip.to_owned()
        } else {
            format!("{ip}:{port}")
        }
    };
    let mut ips = interfaces(lobby.listen);
    let on_host = peer.ip().is_loopback()
        && (host == authority("127.0.0.1") || host == authority("localhost"));
    if !local(peer.ip())
        || origin != format!("http://{host}")
        || !(on_host || ips.iter().any(|ip| host == authority(&ip.to_string())))
    {
        return Err(StatusCode::FORBIDDEN);
    }
    if !on_host {
        ips.retain(|ip| host == authority(&ip.to_string()));
    }
    let addresses = ips.iter().map(|ip| authority(&ip.to_string())).collect();
    Ok(ws
        .max_frame_size(256)
        .max_message_size(256)
        .on_upgrade(move |socket| connect(lobby, socket, ticket.room, addresses))
        .into_response())
}

async fn send(ws: &mut WebSocket, message: Message) -> bool {
    matches!(
        time::timeout(Duration::from_secs(1), ws.send(message)).await,
        Ok(Ok(()))
    )
}

async fn reject(mut ws: WebSocket, reason: &str) {
    send(&mut ws, Message::text(json!({"error":reason}).to_string())).await;
}

async fn connect(lobby: Arc<Lobby>, socket: WebSocket, room: Option<u16>, addresses: Vec<String>) {
    if let Some(code) = room {
        let room = lobby.rooms.lock().unwrap().get(&code).cloned();
        if let Some(tx) = room {
            if let Err(err) = tx.try_send(socket) {
                reject(err.into_inner(), "full").await;
            }
        } else {
            reject(socket, "missing").await;
        }
        return;
    }
    let (tx, rx) = mpsc::channel(1);
    let code = {
        let mut rooms = lobby.rooms.lock().unwrap();
        if rooms.len() >= 64 {
            None
        } else {
            let mut code = rand::random_range(1000..=9999);
            while rooms.contains_key(&code) {
                code = if code == 9999 { 1000 } else { code + 1 };
            }
            rooms.insert(code, tx);
            Some(code)
        }
    };
    let Some(code) = code else {
        return reject(socket, "busy").await;
    };
    let invites: Vec<_> = addresses
        .iter()
        .map(|host| {
            let url = format!("http://{host}/cat/{code}");
            let qr = QrCode::new(&url).expect("short IPv4 invitation");
            let pixels: String = qr
                .to_colors()
                .iter()
                .map(|c| if *c == Color::Dark { '1' } else { '0' })
                .collect();
            json!({"url":url,"pixels":pixels})
        })
        .collect();
    let hello = json!({"code":code, "invites":invites});
    run_room(socket, rx, hello).await;
    lobby.rooms.lock().unwrap().remove(&code);
}

#[derive(Deserialize)]
#[serde(tag = "type", rename_all = "lowercase")]
enum Command {
    Pick { slot: u8 },
    Venue { slot: u8 },
    Ready { value: bool },
    Input { key: u8, down: bool },
    Pause,
    Resume,
    Result,
    Select,
    Pong,
}

#[derive(Serialize, PartialEq, Eq, Clone, Copy, Debug)]
#[serde(rename_all = "lowercase")]
enum Phase {
    Waiting,
    Select,
    Countdown,
    Play,
    Paused,
    Result,
}

#[derive(Serialize)]
struct Room {
    phase: Phase,
    lineup: [u8; 2],
    venue: u8,
    ready: [bool; 2],
    count: u8,
    #[serde(skip)]
    finished: [bool; 2],
    #[serde(skip)]
    inputs: [Vec<(usize, u8, bool)>; 2],
}

impl Room {
    fn new(phase: Phase) -> Self {
        Self {
            phase,
            lineup: [0, 1],
            venue: 0,
            ready: [false; 2],
            count: 0,
            finished: [false; 2],
            inputs: Default::default(),
        }
    }

    // The WebSocket determines the seat. Clients never supply their opponent's inputs or HP.
    fn command(&mut self, id: usize, message: Command) -> bool {
        use Phase::*;
        match (self.phase, message) {
            (Select, Command::Venue { slot }) if id == 0 && !self.ready[0] && slot < 4 => {
                self.venue = slot
            }
            (Select, Command::Pick { slot })
                if !self.ready[id] && slot < 12 && self.lineup[1 - id] != slot =>
            {
                self.lineup[id] = slot
            }
            (Select | Result, Command::Ready { value }) => {
                self.ready[id] = value;
                if self.ready == [true, true] {
                    self.finished = [false; 2];
                    self.phase = Countdown;
                    self.count = 3;
                }
            }
            (Play, Command::Input { key, down }) if key < 8 && self.inputs[id].len() < 32 => {
                self.inputs[id].push((id, key, down));
                return false;
            }
            (Play, Command::Pause) => self.phase = Paused,
            (Paused, Command::Resume) => self.phase = Play,
            (Play | Paused, Command::Result) => {
                // A stale packet from one client must never end the other player's match.
                self.finished[id] = true;
                if self.finished != [true; 2] {
                    return false;
                }
                self.phase = Result;
                self.ready = [false; 2];
            }
            (Result, Command::Select) => {
                self.phase = Select;
                self.ready = [false; 2];
            }
            _ => return false,
        }
        self.inputs.iter_mut().for_each(Vec::clear);
        true
    }

    fn state(&self) -> Message {
        Message::text(serde_json::to_string(self).unwrap())
    }

    fn tick(&mut self) -> Message {
        if self.phase == Phase::Countdown {
            self.count -= 1;
            if self.count == 0 {
                self.phase = Phase::Play;
            }
            return self.state();
        }
        // A single ordered stream is the simulation clock. Keep both edges of a short tap.
        let [left, right] = &mut self.inputs;
        left.append(right);
        let frame = Message::text(serde_json::to_string(left).unwrap());
        left.clear();
        frame
    }
}

async fn receive(socket: &mut Option<WebSocket>) -> Option<Message> {
    match socket {
        Some(ws) => ws.recv().await?.ok(),
        None => std::future::pending().await,
    }
}

async fn deliver(socket: &mut Option<WebSocket>, message: Message) -> bool {
    match socket {
        Some(ws) => send(ws, message).await,
        None => true,
    }
}

enum Event {
    Join(Box<WebSocket>),
    Data(usize, Option<Message>),
    Tick,
    Heartbeat,
}

async fn run_room(host: WebSocket, mut joins: mpsc::Receiver<WebSocket>, hello: serde_json::Value) {
    use Phase::*;
    let mut players = [Some(host), None];
    if !deliver(&mut players[0], Message::text(hello.to_string())).await {
        return;
    }
    let mut room = Room::new(Waiting);
    let mut heartbeat = time::interval(Duration::from_secs(2));
    let mut last = [Instant::now(); 2];
    let mut clock = time::interval(Duration::from_nanos(1_000_000_000 / 60));
    loop {
        let [host, guest] = &mut players;
        let event = tokio::select! {
            Some(socket) = joins.recv() => Event::Join(Box::new(socket)),
            data = receive(host) => Event::Data(0,data),
            data = receive(guest) => Event::Data(1,data),
            _ = clock.tick(), if matches!(room.phase,Countdown | Play) => Event::Tick,
            _ = heartbeat.tick() => Event::Heartbeat,
        };
        let previous = room.phase;
        let outgoing = match event {
            Event::Join(ws) => {
                if guest.is_some() {
                    tokio::spawn(reject(*ws, "full"));
                    continue;
                }
                *guest = Some(*ws);
                last[1] = Instant::now();
                room = Room::new(Select);
                Some(room.state())
            }
            Event::Data(id, Some(Message::Text(text))) => {
                let Ok(command) = serde_json::from_str::<Command>(&text) else {
                    continue;
                };
                last[id] = Instant::now();
                if !room.command(id, command) {
                    continue;
                }
                Some(room.state())
            }
            Event::Data(0, None | Some(Message::Close(_))) => break,
            Event::Data(_, None | Some(Message::Close(_))) => None,
            Event::Data(..) => continue,
            Event::Tick => Some(room.tick()),
            Event::Heartbeat => {
                if last[0].elapsed().as_secs() >= 8 {
                    break;
                }
                if guest.is_some() && last[1].elapsed().as_secs() >= 8 {
                    None
                } else {
                    Some(Message::text(r#"{"ping":true}"#))
                }
            }
        };
        if room.phase != previous {
            match room.phase {
                Countdown => {
                    clock = time::interval_at(
                        Instant::now() + Duration::from_secs(1),
                        Duration::from_secs(1),
                    )
                }
                Play => {
                    clock = time::interval(Duration::from_nanos(1_000_000_000 / 60));
                    clock.set_missed_tick_behavior(time::MissedTickBehavior::Skip);
                }
                _ => {}
            }
        }
        if let Some(msg) = outgoing {
            let (ok1, ok2) = tokio::join!(deliver(host, msg.clone()), deliver(guest, msg));
            if !ok1 {
                break;
            }
            if ok2 {
                continue;
            }
        }
        *guest = None;
        room = Room::new(Waiting);
        if !deliver(host, room.state()).await {
            break;
        }
    }
    deliver(&mut players[1], Message::text(r#"{"error":"closed"}"#)).await;
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn seats_lock_independently_and_countdown_requires_both() {
        let mut room = Room::new(Phase::Select);
        assert!(!room.command(1, Command::Venue { slot: 1 }));
        assert!(!room.command(0, Command::Venue { slot: 4 }));
        assert!(room.command(0, Command::Venue { slot: 3 }));
        assert_eq!(room.venue, 3);
        assert!(!room.command(1, Command::Pick { slot: 0 }));
        assert!(!room.command(0, Command::Pick { slot: 12 }));
        assert!(room.command(0, Command::Pick { slot: 4 }));
        room.command(0, Command::Ready { value: true });
        assert!(!room.command(0, Command::Venue { slot: 2 }));
        assert!(!room.command(0, Command::Pick { slot: 2 }));
        assert!(room.command(1, Command::Pick { slot: 3 }));
        room.command(0, Command::Ready { value: false });
        room.command(1, Command::Ready { value: true });
        assert_eq!(room.phase, Phase::Select);
        room.command(0, Command::Ready { value: true });
        assert_eq!(room.lineup, [4, 3]);
        for remaining in [3, 2, 1] {
            assert_eq!(room.phase, Phase::Countdown);
            assert_eq!(room.count, remaining);
            assert!(!room.command(1, Command::Pick { slot: 5 }));
            room.tick();
        }
        assert_eq!(room.phase, Phase::Play);
    }

    #[test]
    fn short_taps_and_pause_never_leak_into_the_next_frame() {
        let mut room = Room::new(Phase::Play);
        for down in [true, false] {
            room.command(1, Command::Input { key: 4, down });
        }
        room.command(0, Command::Input { key: 8, down: true });
        assert_eq!(room.tick(), Message::text("[[1,4,true],[1,4,false]]"));
        room.command(0, Command::Input { key: 7, down: true });
        assert_eq!(room.tick(), Message::text("[[0,7,true]]"));
        assert_eq!(room.tick(), Message::text("[]"));
        room.command(1, Command::Input { key: 0, down: true });
        room.command(0, Command::Pause);
        room.command(1, Command::Input { key: 4, down: true });
        room.command(1, Command::Resume);
        assert_eq!(room.tick(), Message::text("[]"));
        assert!(!room.command(0, Command::Result));
        assert_eq!(room.phase, Phase::Play);
        assert!(room.command(1, Command::Result));
        assert_eq!(room.phase, Phase::Result);
        assert_eq!(room.ready, [false; 2]);
    }

    #[test]
    fn only_local_players() {
        for ip in ["127.0.0.1", "192.168.1.33", "172.23.4.7", "10.10.1.2"] {
            assert!(local(ip.parse().unwrap()));
        }
        for ip in ["0.0.0.0", "203.0.113.5", "172.32.0.1"] {
            assert!(!local(ip.parse().unwrap()));
        }
    }
}
