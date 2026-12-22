window.SPEECHBENCH_GENERATORS = {
  "schema_version": "0.1.0",
  "generated_by": "speechbench/communicative-asr/compare_generators.py",
  "systems": [
    {
      "system_id": "OPEN_KLATT_BATCH03",
      "system_name": "Open Parametric Klatt Synthesis (Batch 03)",
      "role": "Open-Source VOT Reference Generator",
      "license_tier": "CC0-1.0 / MIT (100% Open)",
      "ganong_status": "Exact 10 to 110 ms VOT; 1.000x RMS calibration; 0.00000 join step",
      "vernacular_status": "N/A (phonetic continuum stimuli)",
      "public_launch_cleared": true,
      "highlight_metric": "1.000x RMS parity \u00b7 0.00000 join step",
      "research_note": "Replaces unverified Charon suffixes with neutral alveolar transitions and exact sample-level acoustic control, serving as the citable public baseline for testing ASR decoders.",
      "eval_summary": null
    },
    {
      "system_id": "ARCHIVED_CHARON_ASR_B02",
      "system_name": "Archived Batch 02 (Charon TTS -> ASR Smoke Test)",
      "role": "TTS-to-ASR Ganong Stress Test",
      "license_tier": "Archived Internal (Unverified TTS Provider)",
      "ganong_status": "0% /t/ survival (5/5 'Dash' on -ash; 4/5 'Desk' + 'Das' on -ask)",
      "vernacular_status": "Not tested in Batch 02",
      "public_launch_cleared": false,
      "highlight_metric": "0% /t/ boundary shift \u00b7 CIS 0.64 mean",
      "research_note": "Demonstrates two distinct machine failures: language-model lock onto real word 'Dash' and lexical-neighbor hallucination ('Desk') when synthetic transitions deviate from natural speech.",
      "eval_summary": {
        "item_count": 4,
        "total_reference_words": 4,
        "micro_wer": 0.75,
        "macro_wer": 0.75,
        "macro_cer": 0.3125,
        "macro_cis": 0.6375,
        "mean_divergence_cis_minus_wer": -0.1125,
        "silent_meaning_break_count": 0,
        "silent_meaning_break_rate": 0.0,
        "tag_counts": {
          "LEXICAL_POLARITY_INVERSION": 0,
          "PHONETIC_BOUNDARY_COLLAPSE": 3,
          "DIALECTAL_VERNACULAR_ERASURE": 0,
          "PRAGMATIC_STANCE_FLATTENING": 0,
          "PROSODIC_STRUCTURAL_LOSS": 0,
          "BENIGN_ORTHOGRAPHIC_DRIFT": 0
        },
        "regime_counts": {
          "FAITHFUL_PRESERVATION": 1,
          "COMPOUND_BREAKDOWN": 3
        }
      }
    },
    {
      "system_id": "ELEVENLABS_FREE_EMPRESS_V4",
      "system_name": "ElevenLabs Free Plan (Empress V4 \u00b7 Signal Show)",
      "role": "Neural TTS Cultural-Dialogue Stress Test",
      "license_tier": "ElevenLabs Free Plan (Attributed to elevenlabs.io)",
      "ganong_status": "Queued for Ganong minimal-pair run",
      "vernacular_status": "Normalized intended 'da' -> 'the' on Take 01 ('Where's da beef?')",
      "public_launch_cleared": true,
      "highlight_metric": "WER 16.7% \u00b7 CIS 0.40 \u00b7 1 Silent Meaning Break",
      "research_note": "Even with explicit vernacular spelling in the prompt, neural synthesis standardized 'da' to 'the', exposing upstream dialectal erasure before ASR is even applied.",
      "eval_summary": {
        "item_count": 2,
        "total_reference_words": 9,
        "micro_wer": 0.1111,
        "macro_wer": 0.1666,
        "macro_cer": 0.1,
        "macro_cis": 0.4,
        "mean_divergence_cis_minus_wer": 0.2334,
        "silent_meaning_break_count": 1,
        "silent_meaning_break_rate": 0.5,
        "tag_counts": {
          "LEXICAL_POLARITY_INVERSION": 0,
          "PHONETIC_BOUNDARY_COLLAPSE": 0,
          "DIALECTAL_VERNACULAR_ERASURE": 1,
          "PRAGMATIC_STANCE_FLATTENING": 0,
          "PROSODIC_STRUCTURAL_LOSS": 0,
          "BENIGN_ORTHOGRAPHIC_DRIFT": 0
        },
        "regime_counts": {
          "SILENT_MEANING_BREAK": 1,
          "FAITHFUL_PRESERVATION": 1
        }
      }
    },
    {
      "system_id": "VOICESTUDIO_LOCAL_SELFHOST",
      "system_name": "VoiceStudio (Local Self-Hosted \u00b7 Signal Show)",
      "role": "Local Self-Hosted Prosody Generator",
      "license_tier": "Local Self-Hosted Free Edition",
      "ganong_status": "Queued for Ganong minimal-pair run",
      "vernacular_status": "Tested on 'Where's da beef?' WAV takes + 5 prosody styles",
      "public_launch_cleared": true,
      "highlight_metric": "5 / 5 unique SHA-256 styles verified",
      "research_note": "SHA-256 auditing caught an initial byte-identical export between 'warm' and 'reassuring'; resolved via open prosody shaping (build_distinct_reassuring_take.py) for 5 distinct contours.",
      "eval_summary": {
        "item_count": 1,
        "total_reference_words": 3,
        "micro_wer": 0.0,
        "macro_wer": 0.0,
        "macro_cer": 0.0,
        "macro_cis": 0.0,
        "mean_divergence_cis_minus_wer": 0.0,
        "silent_meaning_break_count": 0,
        "silent_meaning_break_rate": 0.0,
        "tag_counts": {
          "LEXICAL_POLARITY_INVERSION": 0,
          "PHONETIC_BOUNDARY_COLLAPSE": 0,
          "DIALECTAL_VERNACULAR_ERASURE": 0,
          "PRAGMATIC_STANCE_FLATTENING": 0,
          "PROSODIC_STRUCTURAL_LOSS": 0,
          "BENIGN_ORTHOGRAPHIC_DRIFT": 0
        },
        "regime_counts": {
          "FAITHFUL_PRESERVATION": 1
        }
      }
    }
  ]
};
