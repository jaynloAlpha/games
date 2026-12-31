//! Run on the host only. All the assets needed by both players are inside the executable.
use axum::{
    extract::{ConnectInfo, Path, Request},
    http::{header, StatusCode},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::get,
    serve::ListenerExt,
};
use clayplay::lan;
use include_dir::{include_dir, Dir};
use std::net::SocketAddr;

static GAME: Dir = include_dir!("$CARGO_MANIFEST_DIR/games/cat-duel");

async fn local_only(
    ConnectInfo(peer): ConnectInfo<SocketAddr>,
    req: Request,
    next: Next,
) -> Response {
    if !lan::local(peer.ip()) {
        return StatusCode::FORBIDDEN.into_response();
    }
    next.run(req).await
}

async fn asset(Path(file): Path<String>) -> Response {
    let Some(source) = GAME.get_file(&file) else {
        return StatusCode::NOT_FOUND.into_response();
    };
    let mime = mime_guess::from_path(&file).first_or_octet_stream();
    (
        [
            (header::CONTENT_TYPE, mime.as_ref()),
            (header::CACHE_CONTROL, "no-cache"),
        ],
        source.contents(),
    )
        .into_response()
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let listener = match tokio::net::TcpListener::bind(("0.0.0.0", 8790)).await {
        Ok(s) => s,
        Err(e) if e.kind() == std::io::ErrorKind::AddrInUse => {
            tokio::net::TcpListener::bind(("0.0.0.0", 0)).await?
        }
        Err(e) => return Err(e.into()),
    };
    let addr = listener.local_addr()?;
    let app = lan::router(addr)
        .route("/", get(|| asset(Path("index.html".into()))))
        .route("/{file}", get(asset))
        .route("/games/cat-duel/{file}", get(asset))
        .route(
            "/assets/js/game-load.js",
            get(|| async {
                (
                    [(header::CONTENT_TYPE, "text/javascript; charset=utf-8")],
                    include_str!("../../web/assets/js/game-load.js"),
                )
            }),
        )
        .route(
            "/assets/img/mascot.svg",
            get(|| async {
                (
                    [(header::CONTENT_TYPE, "image/svg+xml")],
                    include_str!("../../web/assets/img/mascot.svg"),
                )
            }),
        )
        .route("/favicon.ico", get(|| async { StatusCode::NO_CONTENT }))
        .layer(middleware::from_fn(local_only));
    let url = format!("http://127.0.0.1:{}/#host", addr.port());
    println!("猫爪对决  |  局域网对战\n\n房主请打开  {url}\n朋友连接同一个局域网，扫描房间二维码即可加入。\n对战时请保留此窗口，关闭窗口会结束联机。");
    #[cfg(windows)]
    if !std::env::args().any(|arg| arg == "--no-open") {
        let _ = std::process::Command::new("rundll32.exe")
            .args(["url.dll,FileProtocolHandler", &url])
            .spawn();
    }
    let listener = listener.tap_io(|tcp| {
        let _ = tcp.set_nodelay(true);
    });
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<SocketAddr>(),
    )
    .with_graceful_shutdown(async {
        let _ = tokio::signal::ctrl_c().await;
    })
    .await?;
    Ok(())
}
