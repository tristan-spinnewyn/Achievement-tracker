//! Structured error returned to the renderer by the commands (`{ code, message }`).

use std::io;

use serde::Serialize;

use crate::net::http::FetchError;
use crate::net::xivapi::XivapiError;
use crate::repo::error::RepoError;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ErrorCode {
    InvalidInput,
    Storage,
    Network,
    ExternalService,
    Platform,
}

#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CommandError {
    pub code: ErrorCode,
    pub message: String,
}

impl CommandError {
    pub fn new(code: ErrorCode, message: impl Into<String>) -> Self {
        Self {
            code,
            message: message.into(),
        }
    }
}

impl From<RepoError> for CommandError {
    fn from(err: RepoError) -> Self {
        let code = match err {
            RepoError::InvalidInput(_) => ErrorCode::InvalidInput,
            RepoError::Io(_) => ErrorCode::Storage,
        };
        Self::new(code, err.to_string())
    }
}

impl From<FetchError> for CommandError {
    fn from(err: FetchError) -> Self {
        Self::new(ErrorCode::Network, err.to_string())
    }
}

impl From<XivapiError> for CommandError {
    fn from(err: XivapiError) -> Self {
        Self::new(ErrorCode::ExternalService, err.to_string())
    }
}

impl From<io::Error> for CommandError {
    fn from(err: io::Error) -> Self {
        Self::new(ErrorCode::Storage, err.to_string())
    }
}

impl From<tauri_plugin_opener::Error> for CommandError {
    fn from(err: tauri_plugin_opener::Error) -> Self {
        Self::new(ErrorCode::Platform, err.to_string())
    }
}

pub type CommandResult<T> = Result<T, CommandError>;

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn serializes_as_structured_code_and_message() {
        let err = CommandError::from(RepoError::InvalidInput("priority 9".into()));
        assert_eq!(
            serde_json::to_value(err).unwrap(),
            json!({ "code": "invalid_input", "message": "invalid input: priority 9" })
        );
        let io = CommandError::from(io::Error::new(io::ErrorKind::NotFound, "no folder"));
        assert_eq!(
            serde_json::to_value(io).unwrap(),
            json!({ "code": "storage", "message": "no folder" })
        );
        let net = CommandError::from(FetchError::Status(503));
        assert_eq!(
            serde_json::to_value(net).unwrap(),
            json!({ "code": "network", "message": "HTTP 503" })
        );
    }
}
