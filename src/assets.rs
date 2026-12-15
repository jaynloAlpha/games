use axum::{
    body::{Body, Bytes},
    extract::Path,
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
};
use flate2::{write::GzEncoder, Compression};
use std::io::Write;
use std::path::{Path as FsPath, PathBuf};
use std::time::UNIX_EPOCH;
use tokio::io::{AsyncReadExt, AsyncSeekExt};

use crate::error::{AppError, AppResult};
use crate::web;

/// 内嵌的 CSS / JS / 字体 / 图片（URL 前缀 `/assets/`，对应嵌入目录 `web/assets/`）。
pub async fn embedded(Path(path): Path<String>) -> Response {
    let relative = path.trim_start_matches('/');
    if relative.is_empty() {
        return StatusCode::NOT_FOUND.into_response();
    }
    let key = format!("assets/{relative}");
    let Some(file) = web::file(&key) else {
        return StatusCode::NOT_FOUND.into_response();
    };
    let cache = if relative.starts_with("fonts/") {
        "public, max-age=31536000, immutable"
    } else if relative.ends_with(".js") || relative.ends_with(".css") {
        // HTML 里的 URL 带内容指纹，可以放心长缓存。
        "public, max-age=31536000, immutable"
    } else {
        "public, max-age=3600"
    };
    (
        [
            (header::CONTENT_TYPE, web::mime(&key)),
            (header::CACHE_CONTROL, cache),
            (header::X_CONTENT_TYPE_OPTIONS, "nosniff"),
        ],
        file.contents(),
    )
        .into_response()
}

pub async fn robots() -> Response {
    let body = "User-agent: *\nAllow: /\nDisallow: /api/\n";
    (
        [
            (header::CONTENT_TYPE, "text/plain; charset=utf-8"),
            (header::CACHE_CONTROL, "public, max-age=3600"),
        ],
        body,
    )
        .into_response()
}

// Only select formats explicitly accepted by the client, including q=0 opt-outs.
fn accepts(value: Option<&axum::http::HeaderValue>, format: &str) -> bool {
    value
        .and_then(|h| h.to_str().ok())
        .unwrap_or("")
        .split(',')
        .any(|item| {
            let mut params = item.split(';');
            params
                .next()
                .unwrap_or("")
                .trim()
                .eq_ignore_ascii_case(format)
                && params
                    .filter_map(|p| p.trim().split_once('='))
                    .all(|(k, v)| {
                        !k.trim().eq_ignore_ascii_case("q")
                            || v.trim().parse::<f32>().unwrap_or(0.0) > 0.0
                    })
        })
}

// A small bounded in-memory cache keeps the game directory read-only. Serialize
// cold compression work so simultaneous players don't encode the same GLB twice.
async fn gzip(path: &FsPath, tag: &str) -> AppResult<Bytes> {
    use std::collections::VecDeque;
    use tokio::sync::Mutex;
    const LIMIT: usize = 24 * 1024 * 1024;
    static CACHE: Mutex<VecDeque<(PathBuf, String, Bytes)>> = Mutex::const_new(VecDeque::new());
    let mut cache = CACHE.lock().await;
    if let Some((_, _, data)) = cache.iter().find(|(p, t, _)| p == path && t == tag) {
        return Ok(data.clone());
    }
    let contents = tokio::fs::read(path).await?;
    let compressed = tokio::task::spawn_blocking(move || {
        let mut encoder = GzEncoder::new(Vec::new(), Compression::fast());
        encoder.write_all(&contents)?;
        encoder.finish()
    })
    .await
    .map_err(|err| AppError::Internal(err.to_string()))??;
    let data = Bytes::from(compressed);
    let mut used: usize = cache.iter().map(|entry| entry.2.len()).sum();
    while used + data.len() > LIMIT {
        let Some(entry) = cache.pop_front() else {
            break;
        };
        used -= entry.2.len();
    }
    cache.push_back((path.to_owned(), tag.to_owned(), data.clone()));
    Ok(data)
}

/// 带 Range 支持的静态文件响应（游戏资源用）。
pub async fn serve_game_file(
    path: PathBuf,
    headers: &HeaderMap,
    cache_control: &str,
) -> AppResult<Response> {
    let mut path = path;
    let mut metadata = tokio::fs::metadata(&path).await?;
    if !metadata.is_file() {
        return Err(AppError::NotFound("文件不存在".into()));
    }
    let png = path.extension().is_some_and(|e| e == "png");
    if png && accepts(headers.get(header::ACCEPT), "image/webp") {
        let compact = path.with_extension("png.webp");
        if let Ok(info) = tokio::fs::symlink_metadata(&compact).await {
            if info.is_file()
                && info.len() > 0
                && info.len() < metadata.len()
                && info.modified()? >= metadata.modified()?
            {
                path = compact;
                metadata = info;
            }
        }
    }
    let total = metadata.len();
    let modified = metadata
        .modified()?
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_nanos();
    let mime = mime_for(&path);
    let compressible = (1024..=8 * 1024 * 1024).contains(&total)
        && matches!(
            path.extension().and_then(|ext| ext.to_str()),
            Some("html" | "js" | "mjs" | "css" | "svg" | "json" | "glb")
        );
    let tag = format!("W/\"{modified:x}-{total:x}\"");
    let mut response = Response::builder()
        .header(header::CACHE_CONTROL, cache_control)
        .header(header::ETAG, &tag)
        .header(header::X_CONTENT_TYPE_OPTIONS, "nosniff");
    if compressible {
        response = response.header(header::VARY, "Accept-Encoding");
    }
    if png {
        response = response.header(header::VARY, "Accept");
    }
    if headers
        .get(header::IF_NONE_MATCH)
        .and_then(|h| h.to_str().ok())
        .is_some_and(|values| {
            values
                .split(',')
                .map(str::trim)
                .any(|v| v == "*" || v.trim_start_matches("W/") == &tag[2..])
        })
    {
        return response
            .status(StatusCode::NOT_MODIFIED)
            .body(Body::empty())
            .map_err(|err| AppError::Internal(err.to_string()));
    }
    response = response.header(header::CONTENT_TYPE, mime);
    let range = headers
        .get(header::RANGE)
        .and_then(|h| h.to_str().ok())
        .and_then(|r| parse_range(r, total));
    if compressible && range.is_none() && accepts(headers.get(header::ACCEPT_ENCODING), "gzip") {
        let data = gzip(&path, &tag).await?;
        return response
            .header(header::CONTENT_ENCODING, "gzip")
            .header(header::CONTENT_LENGTH, data.len())
            .body(Body::from(data))
            .map_err(|err| AppError::Internal(err.to_string()));
    }
    response = response.header(header::ACCEPT_RANGES, "bytes");
    let mut file = tokio::fs::File::open(&path).await?;
    let length = if let Some((start, end)) = range {
        file.seek(std::io::SeekFrom::Start(start)).await?;
        response = response.status(StatusCode::PARTIAL_CONTENT).header(
            header::CONTENT_RANGE,
            format!("bytes {start}-{end}/{total}"),
        );
        end - start + 1
    } else {
        total
    };
    let stream = tokio_util::io::ReaderStream::new(file.take(length));
    response
        .header(header::CONTENT_LENGTH, length)
        .body(Body::from_stream(stream))
        .map_err(|err| AppError::Internal(err.to_string()))
}

/// 只接受单段 `bytes=start-end`，够游戏音频/视频拖动用。
pub fn parse_range(value: &str, total: u64) -> Option<(u64, u64)> {
    let spec = value.strip_prefix("bytes=")?;
    if spec.contains(',') || total == 0 {
        return None;
    }
    let (start_text, end_text) = spec.split_once('-')?;
    if start_text.is_empty() {
        let suffix: u64 = end_text.trim().parse().ok()?;
        if suffix == 0 {
            return None;
        }
        let start = total.saturating_sub(suffix);
        return Some((start, total - 1));
    }
    let start: u64 = start_text.trim().parse().ok()?;
    if start >= total {
        return None;
    }
    let end = if end_text.trim().is_empty() {
        total - 1
    } else {
        end_text.trim().parse::<u64>().ok()?.min(total - 1)
    };
    if end < start {
        return None;
    }
    Some((start, end))
}

fn mime_for(path: &FsPath) -> &'static str {
    let extension = path
        .extension()
        .and_then(|ext| ext.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    match extension.as_str() {
        "html" | "htm" => "text/html; charset=utf-8",
        "css" => "text/css; charset=utf-8",
        "js" | "mjs" => "text/javascript; charset=utf-8",
        "json" => "application/json; charset=utf-8",
        "svg" => "image/svg+xml",
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "avif" => "image/avif",
        "ico" => "image/x-icon",
        "mp3" => "audio/mpeg",
        "ogg" => "audio/ogg",
        "wav" => "audio/wav",
        "m4a" => "audio/mp4",
        "mp4" => "video/mp4",
        "webm" => "video/webm",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "glb" => "model/gltf-binary",
        "wasm" => "application/wasm",
        "txt" => "text/plain; charset=utf-8",
        _ => "application/octet-stream",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn range_parsing() {
        assert_eq!(parse_range("bytes=0-99", 1000), Some((0, 99)));
        assert_eq!(parse_range("bytes=500-", 1000), Some((500, 999)));
        assert_eq!(parse_range("bytes=-100", 1000), Some((900, 999)));
        assert_eq!(parse_range("bytes=1000-", 1000), None);
        assert_eq!(parse_range("bytes=0-1,5-6", 1000), None);
        assert_eq!(parse_range("items=0-1", 1000), None);
    }
}

#[cfg(test)]
mod handler_tests {
    use super::*;
    use http_body_util::BodyExt;
    use std::io::Read;

    #[tokio::test]
    async fn compressed_models_revalidate_and_ranges_stay_uncompressed() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("toy.glb");
        let original = b"repeated data".repeat(800);
        std::fs::write(&path, &original).unwrap();
        let mut headers = HeaderMap::new();
        headers.insert(header::ACCEPT_ENCODING, "br, gzip".parse().unwrap());
        let get = |headers: HeaderMap| {
            let path = path.clone();
            async move { serve_game_file(path, &headers, "no-cache").await.unwrap() }
        };
        let response = get(headers.clone()).await;
        assert_eq!(response.headers()[header::CONTENT_ENCODING], "gzip");
        assert_eq!(response.headers()[header::VARY], "Accept-Encoding");
        let tag = response.headers()[header::ETAG].clone();
        let compressed = response.into_body().collect().await.unwrap().to_bytes();
        assert!(compressed.len() < original.len());
        let mut raw = vec![];
        flate2::read::GzDecoder::new(compressed.as_ref())
            .read_to_end(&mut raw)
            .unwrap();
        assert_eq!(raw, original);
        headers.insert(header::IF_NONE_MATCH, tag);
        assert_eq!(
            get(headers.clone()).await.status(),
            StatusCode::NOT_MODIFIED
        );
        std::fs::write(&path, b"new data".repeat(200)).unwrap();
        assert_eq!(get(headers.clone()).await.status(), StatusCode::OK);
        headers.insert(header::RANGE, "bytes=1-3".parse().unwrap());
        let partial = get(headers.clone()).await;
        assert_eq!(partial.status(), StatusCode::PARTIAL_CONTENT);
        assert!(!partial.headers().contains_key(header::CONTENT_ENCODING));
        assert_eq!(
            &partial.into_body().collect().await.unwrap().to_bytes()[..],
            b"ew "
        );
        headers.remove(header::RANGE);
        headers.insert(header::ACCEPT_ENCODING, "gzip;q=0".parse().unwrap());
        assert!(!get(headers)
            .await
            .headers()
            .contains_key(header::CONTENT_ENCODING));
    }

    #[tokio::test]
    async fn image_variants_respect_accept() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("picture.png");
        std::fs::write(&path, b"original").unwrap();
        std::fs::write(path.with_extension("png.webp"), b"webp").unwrap();
        for (accept, expected) in [
            ("image/webp,image/*", "image/webp"),
            ("image/webp;q=0,*/*", "image/png"),
            ("*/*", "image/png"),
        ] {
            let mut headers = HeaderMap::new();
            headers.insert(header::ACCEPT, accept.parse().unwrap());
            let response = serve_game_file(path.clone(), &headers, "no-cache")
                .await
                .unwrap();
            assert_eq!(response.headers()[header::CONTENT_TYPE], expected);
            assert_eq!(response.headers()[header::VARY], "Accept");
        }
    }

    #[tokio::test]
    async fn serves_embedded_css() {
        let response = embedded(Path("css/app.css".to_string())).await;
        assert_eq!(response.status(), StatusCode::OK);
    }

    #[tokio::test]
    async fn serves_embedded_index() {
        assert!(crate::web::text("index.html").is_some());
    }
}
