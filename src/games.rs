use axum::{
    body::Body,
    extract::{Path, RawQuery, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Redirect, Response},
};
use std::path::PathBuf;

use crate::assets;
use crate::error::{AppError, AppResult};
use crate::state::AppState;
use crate::util;

fn is_hidden(relative: &str) -> bool {
    relative
        .split('/')
        .any(|part| part.starts_with('.') || part.is_empty())
}

pub async fn root_redirect(Path(slug): Path<String>) -> Redirect {
    Redirect::temporary(&format!("/games/{slug}/"))
}

/// 托管游戏自身的静态资源（同源 iframe）。
pub async fn file(
    State(state): State<AppState>,
    Path((slug, path)): Path<(String, String)>,
    RawQuery(query): RawQuery,
    headers: HeaderMap,
) -> AppResult<Response> {
    if path.contains('\\') {
        return Err(AppError::NotFound("文件不存在".into()));
    }
    if state.store.get_published(&slug).await.is_none() {
        return Err(AppError::NotFound("游戏不存在".into()));
    }
    let site_root = state.store.game_dir(&slug);
    let relative = if path.is_empty() || path.ends_with('/') {
        format!("{path}index.html")
    } else {
        path
    };
    if is_hidden(relative.trim_end_matches('/')) || relative == "game.json" {
        return Err(AppError::NotFound("文件不存在".into()));
    }

    let joined = util::safe_join(&site_root, &relative)?;
    let canonical_root = tokio::fs::canonicalize(&site_root).await?;
    let canonical = match tokio::fs::canonicalize(&joined).await {
        Ok(path) => path,
        Err(_) => return Err(AppError::NotFound("文件不存在".into())),
    };
    if !canonical.starts_with(&canonical_root) {
        return Err(AppError::NotFound("文件不存在".into()));
    }

    let target: PathBuf = if canonical.is_dir() {
        canonical.join("index.html")
    } else {
        canonical
    };

    let cache = if fingerprinted(&slug, &relative, query.as_deref()) {
        "public, max-age=31536000, immutable"
    } else if [".html", ".htm", ".js", ".mjs", ".css"]
        .iter()
        .any(|extension| relative.ends_with(extension))
    {
        "no-cache"
    } else {
        "public, max-age=3600"
    };
    assets::serve_game_file(target, &headers, cache).await
}

// honk-trail/release.py stamps these URLs with 64 bits of SHA-256.
// Keep the entry point and worker revalidatable on HTTP as well.
fn fingerprinted(slug: &str, file: &str, query: Option<&str>) -> bool {
    slug == "honk-trail"
        && file != "sw.js"
        && [".js", ".css", ".woff2", ".glb", ".wav", ".png"]
            .iter()
            .any(|suffix| file.ends_with(suffix))
        && query
            .and_then(|q| q.strip_prefix("v="))
            .is_some_and(|key| key.len() == 16 && key.bytes().all(|c| c.is_ascii_hexdigit()))
}

pub async fn cover(
    State(state): State<AppState>,
    Path(slug): Path<String>,
    headers: HeaderMap,
) -> AppResult<Response> {
    let Some(path) = state.store.cover_path(&slug).await else {
        return Err(AppError::NotFound("没有封面".into()));
    };
    assets::serve_game_file(path, &headers, "public, max-age=604800, immutable").await
}

pub async fn favicon() -> Response {
    (
        StatusCode::PERMANENT_REDIRECT,
        [(header::LOCATION, "/assets/img/favicon.svg")],
        Body::empty(),
    )
        .into_response()
}

#[cfg(test)]
mod tests {
    use super::fingerprinted;

    #[test]
    fn immutable_only_for_release_assets() {
        let hash = Some("v=0123456789abcdef");
        assert!(fingerprinted("honk-trail", "art/village.glb", hash));
        assert!(fingerprinted("honk-trail", "village.js", hash));
        assert!(!fingerprinted("honk-trail", "index.html", hash));
        assert!(!fingerprinted("honk-trail", "sw.js", hash));
        assert!(!fingerprinted("honk-trail", "world.js", Some("v=29")));
        assert!(!fingerprinted("honk-trail", "world.js", None));
        assert!(!fingerprinted("other", "village.js", hash));
    }
}
