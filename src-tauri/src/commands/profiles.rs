//! Local learner profile commands (spec 0024).

use chrono::Utc;
use tauri::{AppHandle, Runtime};

use crate::models::{
    Attempt, BridgeError, LayoutId, Profile, ProfileState, StoreMeta, UiLanguage,
    LEGACY_SCHEMA_VERSION, PROFILE_LIMIT, SCHEMA_VERSION,
};
use crate::store::open_store;

#[derive(Debug, Clone, serde::Deserialize)]
struct LegacyAttempt {
    id: String,
    #[serde(rename = "lessonId")]
    lesson_id: String,
    layout: LayoutId,
    #[serde(rename = "startedAt")]
    started_at: String,
    #[serde(rename = "durationMs")]
    duration_ms: u64,
    wpm: f64,
    accuracy: f64,
    #[serde(default)]
    errors: Vec<u32>,
    completed: bool,
}

fn now_iso() -> String {
    Utc::now().to_rfc3339()
}

fn profile_id(index: usize) -> String {
    let millis = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    format!("p{millis}-{index}")
}

fn read_profiles<R: Runtime>(
    store: &tauri_plugin_store::Store<R>,
) -> Result<Vec<Profile>, BridgeError> {
    let value = store
        .get("profiles")
        .ok_or_else(|| BridgeError::new("store-read-failed", "profiles are missing".to_string()))?;
    serde_json::from_value(value).map_err(|err| {
        BridgeError::new(
            "store-read-failed",
            format!("profiles cannot be decoded: {err}"),
        )
    })
}

fn read_meta<R: Runtime>(store: &tauri_plugin_store::Store<R>) -> Result<StoreMeta, BridgeError> {
    let value = store.get("meta").ok_or_else(|| {
        BridgeError::new("store-read-failed", "store meta is missing".to_string())
    })?;
    serde_json::from_value(value).map_err(|err| {
        BridgeError::new(
            "store-read-failed",
            format!("store meta cannot be decoded: {err}"),
        )
    })
}

fn sort_profiles(profiles: &mut [Profile]) {
    profiles.sort_by(|a, b| {
        a.created_at
            .cmp(&b.created_at)
            .then_with(|| a.id.cmp(&b.id))
    });
}

fn default_name(profile_count: usize, language: UiLanguage) -> String {
    match language {
        UiLanguage::En => format!("Learner {}", profile_count),
        UiLanguage::Ne => format!("शिक्षार्थी {}", profile_count),
    }
}

fn touch_meta(meta: &mut StoreMeta) {
    meta.updated_at = now_iso();
}

fn state_from_store<R: Runtime>(
    store: &tauri_plugin_store::Store<R>,
) -> Result<ProfileState, BridgeError> {
    let mut profiles = read_profiles(store)?;
    sort_profiles(&mut profiles);
    if profiles.is_empty() || profiles.len() > PROFILE_LIMIT {
        return Err(BridgeError::new(
            "store-read-failed",
            "profile count is invalid".to_string(),
        ));
    }
    let mut meta = read_meta(store)?;
    if meta.schema_version != SCHEMA_VERSION {
        return Err(BridgeError::new(
            "migration-failed",
            format!("unknown store schema version {}", meta.schema_version),
        ));
    }
    let mut notice = None;
    if !profiles.iter().any(|p| p.id == meta.active_profile_id) {
        meta.active_profile_id = profiles[0].id.clone();
        touch_meta(&mut meta);
        store.set(
            "meta",
            serde_json::to_value(&meta).map_err(|err| {
                BridgeError::new(
                    "store-write-failed",
                    format!("meta cannot be encoded: {err}"),
                )
            })?,
        );
        store.save().map_err(|err| {
            BridgeError::new("store-write-failed", format!("meta cannot be saved: {err}"))
        })?;
        notice = Some("invalid-active-profile-repaired".to_string());
    }
    Ok(ProfileState {
        profiles,
        active_profile_id: meta.active_profile_id,
        notice,
    })
}

/// Initialize profiles and migrate legacy attempts once.
#[tauri::command]
pub fn initialize_profiles<R: Runtime>(app: AppHandle<R>) -> Result<ProfileState, BridgeError> {
    let store = open_store(&app)?;
    if let Some(meta_value) = store.get("meta") {
        let meta: StoreMeta = serde_json::from_value(meta_value).map_err(|err| {
            BridgeError::new(
                "migration-failed",
                format!("store meta cannot be decoded: {err}"),
            )
        })?;
        if meta.schema_version == SCHEMA_VERSION {
            return state_from_store(&store);
        }
        if meta.schema_version != LEGACY_SCHEMA_VERSION {
            return Err(BridgeError::new(
                "migration-failed",
                format!("unknown store schema version {}", meta.schema_version),
            ));
        }
    }

    let now = now_iso();
    let language = match store
        .get("settings")
        .and_then(|v| v.get("uiLanguage").cloned())
    {
        Some(value) => serde_json::from_value::<UiLanguage>(value).unwrap_or(UiLanguage::En),
        None => UiLanguage::En,
    };
    let legacy_attempts = match store.get("attempts") {
        Some(value) => serde_json::from_value::<Vec<LegacyAttempt>>(value).map_err(|err| {
            BridgeError::new(
                "migration-failed",
                format!("legacy attempts cannot be decoded: {err}"),
            )
        })?,
        None => Vec::new(),
    };
    for attempt in &legacy_attempts {
        if !(0.0..=100.0).contains(&attempt.accuracy)
            || !attempt.wpm.is_finite()
            || attempt.wpm < 0.0
            || attempt.duration_ms == 0
            || attempt.lesson_id.trim().is_empty()
        {
            return Err(BridgeError::new(
                "migration-failed",
                "a legacy attempt is invalid".to_string(),
            ));
        }
    }
    let profile_id = profile_id(1);
    let progress_started_at = legacy_attempts
        .iter()
        .map(|attempt| attempt.started_at.as_str())
        .min()
        .unwrap_or(now.as_str())
        .to_string();
    let profile = Profile {
        id: profile_id.clone(),
        name: default_name(1, language),
        created_at: now.clone(),
        progress_started_at,
    };
    let attempts: Vec<Attempt> = legacy_attempts
        .into_iter()
        .map(|attempt| Attempt {
            id: attempt.id,
            lesson_id: attempt.lesson_id,
            layout: attempt.layout,
            started_at: attempt.started_at,
            duration_ms: attempt.duration_ms,
            wpm: attempt.wpm,
            accuracy: attempt.accuracy,
            errors: attempt.errors,
            completed: attempt.completed,
            profile_id: profile_id.clone(),
        })
        .collect();
    let meta = StoreMeta {
        schema_version: SCHEMA_VERSION,
        created_at: now.clone(),
        updated_at: now,
        active_profile_id: profile_id,
    };

    store.set(
        "profiles",
        serde_json::to_value(vec![profile.clone()]).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("profiles cannot be encoded: {err}"),
            )
        })?,
    );
    store.set(
        "attempts",
        serde_json::to_value(&attempts).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("attempts cannot be encoded: {err}"),
            )
        })?,
    );
    store.set(
        "meta",
        serde_json::to_value(&meta).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("meta cannot be encoded: {err}"),
            )
        })?,
    );
    store.save().map_err(|err| {
        BridgeError::new(
            "migration-failed",
            format!("migrated profile state cannot be saved: {err}"),
        )
    })?;
    Ok(ProfileState {
        profiles: vec![profile],
        active_profile_id: meta.active_profile_id,
        notice: None,
    })
}

#[tauri::command]
pub fn get_profiles<R: Runtime>(app: AppHandle<R>) -> Result<ProfileState, BridgeError> {
    let store = open_store(&app)?;
    state_from_store(&store)
}

fn validate_name(name: &str) -> Result<String, BridgeError> {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        return Err(BridgeError::new(
            "validation-failed",
            "profile name is required".to_string(),
        ));
    }
    if trimmed.chars().count() > 40 {
        return Err(BridgeError::new(
            "validation-failed",
            "profile name must be at most 40 characters".to_string(),
        ));
    }
    Ok(trimmed.to_string())
}

fn name_taken(profiles: &[Profile], name: &str, except_id: Option<&str>) -> bool {
    let key = name.trim().to_lowercase();
    profiles.iter().any(|profile| {
        except_id != Some(profile.id.as_str()) && profile.name.trim().to_lowercase() == key
    })
}

fn suggested_name<R: Runtime>(
    store: &tauri_plugin_store::Store<R>,
    profiles: &[Profile],
) -> String {
    let language = store
        .get("settings")
        .and_then(|v| v.get("uiLanguage").cloned())
        .and_then(|v| serde_json::from_value::<UiLanguage>(v).ok())
        .unwrap_or(UiLanguage::En);
    let mut number = profiles.len() + 1;
    loop {
        let candidate = default_name(number, language);
        if !name_taken(profiles, &candidate, None) {
            return candidate;
        }
        number += 1;
    }
}

#[tauri::command]
pub fn create_profile<R: Runtime>(
    app: AppHandle<R>,
    name: String,
) -> Result<ProfileState, BridgeError> {
    let store = open_store(&app)?;
    let mut profiles = read_profiles(&store)?;
    if profiles.len() >= PROFILE_LIMIT {
        return Err(BridgeError::new(
            "profile-limit-reached",
            "a maximum of five profiles is allowed".to_string(),
        ));
    }
    let name = validate_name(&name)?;
    if name_taken(&profiles, &name, None) {
        return Err(BridgeError::new(
            "name-taken",
            "a profile already uses that name".to_string(),
        ));
    }
    let now = now_iso();
    let profile = Profile {
        id: profile_id(profiles.len() + 1),
        name,
        created_at: now.clone(),
        progress_started_at: now,
    };
    let created_id = profile.id.clone();
    profiles.push(profile);
    sort_profiles(&mut profiles);
    let mut meta = read_meta(&store)?;
    meta.active_profile_id = created_id;
    touch_meta(&mut meta);
    store.set(
        "profiles",
        serde_json::to_value(&profiles).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("profiles cannot be encoded: {err}"),
            )
        })?,
    );
    store.set(
        "meta",
        serde_json::to_value(&meta).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("meta cannot be encoded: {err}"),
            )
        })?,
    );
    store.save().map_err(|err| {
        BridgeError::new(
            "store-write-failed",
            format!("profiles cannot be saved: {err}"),
        )
    })?;
    Ok(ProfileState {
        profiles,
        active_profile_id: meta.active_profile_id,
        notice: None,
    })
}

#[tauri::command]
pub fn rename_profile<R: Runtime>(
    app: AppHandle<R>,
    profile_id: String,
    name: String,
) -> Result<Profile, BridgeError> {
    let store = open_store(&app)?;
    let mut profiles = read_profiles(&store)?;
    let name = validate_name(&name)?;
    if name_taken(&profiles, &name, Some(&profile_id)) {
        return Err(BridgeError::new(
            "name-taken",
            "a profile already uses that name".to_string(),
        ));
    }
    let profile = profiles
        .iter_mut()
        .find(|profile| profile.id == profile_id)
        .ok_or_else(|| BridgeError::new("not-found", "profile was not found".to_string()))?;
    profile.name = name;
    let mut meta = read_meta(&store)?;
    touch_meta(&mut meta);
    let updated = profile.clone();
    store.set(
        "profiles",
        serde_json::to_value(&profiles).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("profiles cannot be encoded: {err}"),
            )
        })?,
    );
    store.set(
        "meta",
        serde_json::to_value(&meta).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("meta cannot be encoded: {err}"),
            )
        })?,
    );
    store.save().map_err(|err| {
        BridgeError::new(
            "store-write-failed",
            format!("profile cannot be saved: {err}"),
        )
    })?;
    Ok(updated)
}

#[tauri::command]
pub fn set_active_profile<R: Runtime>(
    app: AppHandle<R>,
    profile_id: String,
) -> Result<ProfileState, BridgeError> {
    let store = open_store(&app)?;
    let profiles = read_profiles(&store)?;
    if !profiles.iter().any(|profile| profile.id == profile_id) {
        return Err(BridgeError::new(
            "not-found",
            "profile was not found".to_string(),
        ));
    }
    let mut meta = read_meta(&store)?;
    meta.active_profile_id = profile_id;
    touch_meta(&mut meta);
    store.set(
        "meta",
        serde_json::to_value(&meta).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("meta cannot be encoded: {err}"),
            )
        })?,
    );
    store.save().map_err(|err| {
        BridgeError::new(
            "store-write-failed",
            format!("active profile cannot be saved: {err}"),
        )
    })?;
    state_from_store(&store)
}

#[tauri::command]
pub fn reset_profile_progress<R: Runtime>(
    app: AppHandle<R>,
    profile_id: String,
) -> Result<Profile, BridgeError> {
    let store = open_store(&app)?;
    let mut profiles = read_profiles(&store)?;
    let profile = profiles
        .iter_mut()
        .find(|profile| profile.id == profile_id)
        .ok_or_else(|| BridgeError::new("not-found", "profile was not found".to_string()))?;
    profile.progress_started_at = now_iso();
    let updated = profile.clone();
    let mut meta = read_meta(&store)?;
    touch_meta(&mut meta);
    store.set(
        "profiles",
        serde_json::to_value(&profiles).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("profiles cannot be encoded: {err}"),
            )
        })?,
    );
    store.set(
        "meta",
        serde_json::to_value(&meta).map_err(|err| {
            BridgeError::new(
                "store-write-failed",
                format!("meta cannot be encoded: {err}"),
            )
        })?,
    );
    store.save().map_err(|err| {
        BridgeError::new(
            "store-write-failed",
            format!("profile reset cannot be saved: {err}"),
        )
    })?;
    Ok(updated)
}

#[allow(dead_code)]
fn _suggested_name_api<R: Runtime>(
    store: &tauri_plugin_store::Store<R>,
    profiles: &[Profile],
) -> String {
    suggested_name(store, profiles)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn profile(id: &str, name: &str) -> Profile {
        Profile {
            id: id.to_string(),
            name: name.to_string(),
            created_at: "2026-01-01T00:00:00Z".to_string(),
            progress_started_at: "2026-01-01T00:00:00Z".to_string(),
        }
    }

    #[test]
    fn profile_name_validation_trims_required_and_limits_unicode_characters() {
        assert_eq!(validate_name("  Asha  ").expect("valid"), "Asha");
        assert!(validate_name("   ").is_err());
        assert!(validate_name("界".repeat(41).as_str()).is_err());
    }

    #[test]
    fn profile_name_uniqueness_is_trimmed_and_case_insensitive() {
        let profiles = vec![profile("p1", "Asha")];
        assert!(name_taken(&profiles, "  ASHA ", None));
        assert!(!name_taken(&profiles, "Asha", Some("p1")));
    }

    #[test]
    fn profile_order_is_creation_time_then_id() {
        let mut profiles = vec![profile("p2", "Second"), profile("p1", "First")];
        sort_profiles(&mut profiles);
        assert_eq!(profiles[0].id, "p1");
        assert_eq!(profiles[1].id, "p2");
    }
}
