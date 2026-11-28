//! Servidor local de Stremio. Con torrents, `stats.json` lista lo que se está descargando con el
//! nombre del fichero ("[SubsPlease] Frieren - 07 (1080p).mkv"). Con Real-Debrid u otros enlaces
//! directos probablemente no aparece nada: el diagnóstico lo dirá.

use crate::http::{clip, get_local};
use crate::{Signal, SourceReport};
use serde_json::Value;

const PORT: u16 = 11470;

pub fn stats() -> SourceReport {
    let response = match get_local(PORT, "/stats.json", &[]) {
        Ok(r) => r,
        Err(_) => return SourceReport::failed("Stremio no está abierto (nada escucha en 127.0.0.1:11470)."),
    };
    if response.status != 200 {
        return SourceReport::failed(format!("El servidor de Stremio respondió {}.", response.status));
    }
    let json: Value = match serde_json::from_str(&response.body) {
        Ok(v) => v,
        Err(e) => {
            let mut report = SourceReport::failed(format!("Respuesta no válida: {e}"));
            report.raw = Some(clip(&response.body, 2000));
            return report;
        }
    };
    let mut names = Vec::new();
    collect_names(&json, 0, &mut names);
    let items = names
        .into_iter()
        .map(|title| Signal { app: "stremio".into(), title, ..Default::default() })
        .collect();
    let mut report = SourceReport::ok(items);
    report.raw = Some(clip(&response.body, 2000));
    report
}

/// Busca nombres de torrent/fichero sin depender del formato exacto (no está documentado).
fn collect_names(value: &Value, depth: usize, out: &mut Vec<String>) {
    if depth > 4 || out.len() >= 20 {
        return;
    }
    match value {
        Value::Object(map) => {
            for (key, v) in map {
                if let Value::String(s) = v {
                    let key = key.to_ascii_lowercase();
                    if (key == "name" || key == "streamname" || key == "filename" || key == "path")
                        && !s.is_empty()
                        && !out.contains(s)
                    {
                        out.push(s.clone());
                    }
                } else {
                    collect_names(v, depth + 1, out);
                }
            }
        }
        Value::Array(items) => {
            for v in items {
                collect_names(v, depth + 1, out);
            }
        }
        _ => {}
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn encuentra_nombres_en_cualquier_nivel() {
        let json: Value = serde_json::from_str(
            r#"{"abc123": {"name": "[SubsPlease] Frieren - 07 (1080p)", "files": [{"name": "Frieren - 07.mkv", "length": 1}]}}"#,
        )
        .unwrap();
        let mut names = vec![];
        collect_names(&json, 0, &mut names);
        names.sort();
        assert_eq!(names, vec!["Frieren - 07.mkv", "[SubsPlease] Frieren - 07 (1080p)"]);
    }
}
