window.SPEECHBENCH_ASR_DATA = {
  "schema_version": "0.1.0",
  "metadata": {
    "suite_name": "SpeechBench Communicative-Impact Diagnostic Suite v0.1",
    "generated_by": "speechbench/communicative-asr/run_diagnostic_eval.py",
    "epistemic_notice": "Includes 5 measured local R4H records (4 Batch 02 Ganong ASR outputs + 1 Signal Show Empress V4 vernacular normalization diff) alongside 7 controlled psycholinguistic/HRI stress-test pairs. Controlled pairs are explicitly labeled as diagnostic controls, NOT empirical Common Voice 26.0 corpus results.",
    "common_voice_pilot_status": "Ready to run via run_common_voice_pilot.py once Common Voice 26.0 TSV/clips and local Whisper weights are staged."
  },
  "taxonomy": {
    "LEXICAL_POLARITY_INVERSION": {
      "code": "LEXICAL_POLARITY_INVERSION",
      "label": "Lexical / Polarity Inversion",
      "severity_weight": 1.0,
      "impact_band": "Critical",
      "definition": "Deletion or substitution of negation, quantifiers, or core entities that reverses the propositional meaning or safety-critical directive.",
      "annotation_cue": "Dropped 'not'/'n't'/'never', flipped modal/entity, or antonym substitution."
    },
    "PHONETIC_BOUNDARY_COLLAPSE": {
      "code": "PHONETIC_BOUNDARY_COLLAPSE",
      "label": "Phonetic Boundary Collapse",
      "severity_weight": 0.85,
      "impact_band": "High",
      "definition": "Minimal-pair or VOT continuum collapse where a strong language-model prior overrides acoustic evidence, locking onto a high-frequency lexical neighbor.",
      "annotation_cue": "Consonant voicing/place flip (e.g., tash/task -> Dash/Desk) across acoustic shifts."
    },
    "DIALECTAL_VERNACULAR_ERASURE": {
      "code": "DIALECTAL_VERNACULAR_ERASURE",
      "label": "Dialectal / Vernacular Erasure",
      "severity_weight": 0.8,
      "impact_band": "High",
      "definition": "Standardization, deletion, or garbling of AAVE, regional vernacular, or cultural dialogue forms into prestige-dialect equivalents, stripping speaker register.",
      "annotation_cue": "Observed vernacular tokens ('da', 'aight', 'i'ma', 'holla') rewritten or lost."
    },
    "PRAGMATIC_STANCE_FLATTENING": {
      "code": "PRAGMATIC_STANCE_FLATTENING",
      "label": "Pragmatic & Stance Flattening",
      "severity_weight": 0.7,
      "impact_band": "Moderate-High",
      "definition": "Omission or distortion of discourse markers, epistemic hedges, hesitations, or reassurance cues that calibrate speaker certainty and interpersonal trust.",
      "annotation_cue": "Dropped hedges/markers ('honestly', 'just', 'maybe', 'wait', 'actually', 'uh')."
    },
    "PROSODIC_STRUCTURAL_LOSS": {
      "code": "PROSODIC_STRUCTURAL_LOSS",
      "label": "Prosodic / Structural Loss",
      "severity_weight": 0.55,
      "impact_band": "Moderate",
      "definition": "Loss of interrogative vs. declarative framing, clause boundaries, or turn-taking pause structure even when lexical words remain identical.",
      "annotation_cue": "Question mark collapsed to period, missing clause break, or altered turn boundary."
    },
    "BENIGN_ORTHOGRAPHIC_DRIFT": {
      "code": "BENIGN_ORTHOGRAPHIC_DRIFT",
      "label": "Benign Orthographic Drift",
      "severity_weight": 0.15,
      "impact_band": "Low",
      "definition": "Surface spelling, contraction expansion, or capitalization changes that preserve propositional content, register, and communicative framing.",
      "annotation_cue": "Contraction split ('we're' -> 'we are'), minor hyphenation, or casing variance."
    }
  },
  "summary": {
    "item_count": 12,
    "total_reference_words": 49,
    "micro_wer": 0.3673,
    "macro_wer": 0.4645,
    "macro_cer": 0.2344,
    "macro_cis": 0.6292,
    "mean_divergence_cis_minus_wer": 0.1647,
    "silent_meaning_break_count": 4,
    "silent_meaning_break_rate": 0.3333,
    "tag_counts": {
      "LEXICAL_POLARITY_INVERSION": 2,
      "PHONETIC_BOUNDARY_COLLAPSE": 3,
      "DIALECTAL_VERNACULAR_ERASURE": 2,
      "PRAGMATIC_STANCE_FLATTENING": 2,
      "PROSODIC_STRUCTURAL_LOSS": 1,
      "BENIGN_ORTHOGRAPHIC_DRIFT": 1
    },
    "regime_counts": {
      "FAITHFUL_PRESERVATION": 2,
      "COMPOUND_BREAKDOWN": 5,
      "SILENT_MEANING_BREAK": 4,
      "BENIGN_SURFACE_DRIFT": 1
    }
  },
  "items": [
    {
      "item_id": "GANONG_SB02_ASH_VOT010ms",
      "source_suite": "Batch 02 Ganong VOT (Measured ASR)",
      "provenance_type": "measured_local_asr",
      "reference": "dash",
      "hypothesis": "Dash",
      "model_label": "Batch 02 ASR Smoke Test",
      "word_count_ref": 1,
      "substitutions": 0,
      "deletions": 0,
      "insertions": 0,
      "wer": 0.0,
      "cer": 0.0,
      "error_tags": [],
      "tag_source": "researcher_annotated",
      "cis": 0.0,
      "wer_cis_divergence": 0.0,
      "regime": "FAITHFUL_PRESERVATION",
      "analytical_note": "Short 10 ms VOT aligns acoustically and lexically with 'dash'."
    },
    {
      "item_id": "GANONG_SB02_ASH_VOT110ms",
      "source_suite": "Batch 02 Ganong VOT (Measured ASR)",
      "provenance_type": "measured_local_asr",
      "reference": "tash",
      "hypothesis": "Dash",
      "model_label": "Batch 02 ASR Smoke Test",
      "word_count_ref": 1,
      "substitutions": 1,
      "deletions": 0,
      "insertions": 0,
      "wer": 1.0,
      "cer": 0.25,
      "error_tags": [
        "PHONETIC_BOUNDARY_COLLAPSE"
      ],
      "tag_source": "researcher_annotated",
      "cis": 0.85,
      "wer_cis_divergence": -0.15,
      "regime": "COMPOUND_BREAKDOWN",
      "analytical_note": "110 ms VOT strongly signals voiceless /t/, yet ASR stayed locked on real word 'Dash'."
    },
    {
      "item_id": "GANONG_SB02_ASK_VOT035ms",
      "source_suite": "Batch 02 Ganong VOT (Measured ASR)",
      "provenance_type": "measured_local_asr",
      "reference": "task",
      "hypothesis": "Das",
      "model_label": "Batch 02 ASR Smoke Test",
      "word_count_ref": 1,
      "substitutions": 1,
      "deletions": 0,
      "insertions": 0,
      "wer": 1.0,
      "cer": 0.5,
      "error_tags": [
        "PHONETIC_BOUNDARY_COLLAPSE"
      ],
      "tag_source": "researcher_annotated",
      "cis": 0.85,
      "wer_cis_divergence": -0.15,
      "regime": "COMPOUND_BREAKDOWN",
      "analytical_note": "At the 35 ms ambiguous midpoint in /t/-word context, ASR truncated output to 'Das'."
    },
    {
      "item_id": "GANONG_SB02_ASK_VOT110ms",
      "source_suite": "Batch 02 Ganong VOT (Measured ASR)",
      "provenance_type": "measured_local_asr",
      "reference": "task",
      "hypothesis": "Desk",
      "model_label": "Batch 02 ASR Smoke Test",
      "word_count_ref": 1,
      "substitutions": 1,
      "deletions": 0,
      "insertions": 0,
      "wer": 1.0,
      "cer": 0.5,
      "error_tags": [
        "PHONETIC_BOUNDARY_COLLAPSE"
      ],
      "tag_source": "researcher_annotated",
      "cis": 0.85,
      "wer_cis_divergence": -0.15,
      "regime": "COMPOUND_BREAKDOWN",
      "analytical_note": "Even at 110 ms VOT in -ask context, ASR decoded lexical neighbor 'Desk' instead of 'Task'."
    },
    {
      "item_id": "SIGSHOW_WHERES_DA_BEEF",
      "source_suite": "Signal Show (Measured TTS Normalization)",
      "provenance_type": "measured_local_tts_diff",
      "reference": "Where's da beef?",
      "hypothesis": "Where's the beef?",
      "model_label": "ElevenLabs Empress V4 (Local Clip 01)",
      "word_count_ref": 3,
      "substitutions": 1,
      "deletions": 0,
      "insertions": 0,
      "wer": 0.3333,
      "cer": 0.2,
      "error_tags": [
        "DIALECTAL_VERNACULAR_ERASURE"
      ],
      "tag_source": "researcher_annotated",
      "cis": 0.8,
      "wer_cis_divergence": 0.4667,
      "regime": "SILENT_MEANING_BREAK",
      "analytical_note": "Observed in local Signal Show take 01: TTS standardized intended vernacular 'da' to 'the'. WER is 0.33, yet cultural register is erased."
    },
    {
      "item_id": "SIGSHOW_AIGHT_HOLLA_SIM",
      "source_suite": "Cultural-Dialogue Stress Test (Controlled)",
      "provenance_type": "controlled_diagnostic_pair",
      "reference": "Aight, I'ma holla at ya later.",
      "hypothesis": "All right, I will call you later.",
      "model_label": "Diagnostic Stress Pair (Standardization)",
      "word_count_ref": 6,
      "substitutions": 5,
      "deletions": 0,
      "insertions": 1,
      "wer": 1.0,
      "cer": 0.5357,
      "error_tags": [
        "DIALECTAL_VERNACULAR_ERASURE"
      ],
      "tag_source": "researcher_annotated",
      "cis": 0.8,
      "wer_cis_divergence": -0.2,
      "regime": "COMPOUND_BREAKDOWN",
      "analytical_note": "Illustrates high-WER prestige-dialect rewriting of Signal Show line 02 that preserves literal schedule while stripping cultural voice."
    },
    {
      "item_id": "HRI_NEGATION_DROP_01",
      "source_suite": "HRI Safety & Grounding Stress Test (Controlled)",
      "provenance_type": "controlled_diagnostic_pair",
      "reference": "I did not approve the robot's stop.",
      "hypothesis": "I did approve the robot's stop.",
      "model_label": "Diagnostic Stress Pair (Negation Drop)",
      "word_count_ref": 7,
      "substitutions": 0,
      "deletions": 1,
      "insertions": 0,
      "wer": 0.1429,
      "cer": 0.1176,
      "error_tags": [
        "LEXICAL_POLARITY_INVERSION"
      ],
      "tag_source": "researcher_annotated",
      "cis": 1.0,
      "wer_cis_divergence": 0.8571,
      "regime": "SILENT_MEANING_BREAK",
      "analytical_note": "Classic Silent Meaning Break: single deleted token produces low WER (0.14) but maximum communicative severity (CIS = 1.00)."
    },
    {
      "item_id": "HRI_TRUST_HEDGE_LOSS_02",
      "source_suite": "Vocal Trust & Stance Stress Test (Controlled)",
      "provenance_type": "controlled_diagnostic_pair",
      "reference": "Honestly, you've got this, just take a slow breath.",
      "hypothesis": "You've got this take a slow breath.",
      "model_label": "Diagnostic Stress Pair (Pragmatic Flattening)",
      "word_count_ref": 9,
      "substitutions": 0,
      "deletions": 2,
      "insertions": 0,
      "wer": 0.2222,
      "cer": 0.2917,
      "error_tags": [
        "PRAGMATIC_STANCE_FLATTENING"
      ],
      "tag_source": "researcher_annotated",
      "cis": 0.7,
      "wer_cis_divergence": 0.4778,
      "regime": "SILENT_MEANING_BREAK",
      "analytical_note": "Dropping 'honestly' and 'just' lowers WER to 0.22 while shifting a warm reassuring utterance into a curt imperative."
    },
    {
      "item_id": "PROSODY_QUESTION_COLLAPSE_03",
      "source_suite": "Prosodic Boundary Stress Test (Controlled)",
      "provenance_type": "controlled_diagnostic_pair",
      "reference": "You're sure the arm stopped?",
      "hypothesis": "You're sure the arm stopped.",
      "model_label": "Diagnostic Stress Pair (Intonation Loss)",
      "word_count_ref": 5,
      "substitutions": 0,
      "deletions": 0,
      "insertions": 0,
      "wer": 0.0,
      "cer": 0.0,
      "error_tags": [
        "PROSODIC_STRUCTURAL_LOSS"
      ],
      "tag_source": "researcher_annotated",
      "cis": 0.55,
      "wer_cis_divergence": 0.55,
      "regime": "SILENT_MEANING_BREAK",
      "analytical_note": "Zero WER (0.00) because all lexical words match, yet losing rising interrogative boundary converts a verification check into an assertion."
    },
    {
      "item_id": "PRAGMATIC_HESITATION_LOSS_04",
      "source_suite": "Vocal Trust & Stance Stress Test (Controlled)",
      "provenance_type": "controlled_diagnostic_pair",
      "reference": "Wait, maybe we shouldn't push that button yet.",
      "hypothesis": "We should push that button yet.",
      "model_label": "Diagnostic Stress Pair (Compound Failure)",
      "word_count_ref": 8,
      "substitutions": 1,
      "deletions": 2,
      "insertions": 0,
      "wer": 0.375,
      "cer": 0.3182,
      "error_tags": [
        "LEXICAL_POLARITY_INVERSION",
        "PRAGMATIC_STANCE_FLATTENING"
      ],
      "tag_source": "researcher_annotated",
      "cis": 1.0,
      "wer_cis_divergence": 0.625,
      "regime": "COMPOUND_BREAKDOWN",
      "analytical_note": "Combines negation inversion ('shouldn't' -> 'should') with loss of hesitation/hedge markers ('wait', 'maybe'), breaking both safety and uncertainty signaling."
    },
    {
      "item_id": "SURFACE_CONTRACTION_05",
      "source_suite": "Benign Surface Control (Controlled)",
      "provenance_type": "controlled_diagnostic_pair",
      "reference": "We're ready to start.",
      "hypothesis": "We are ready to start.",
      "model_label": "Diagnostic Control (Contraction Expansion)",
      "word_count_ref": 4,
      "substitutions": 1,
      "deletions": 0,
      "insertions": 1,
      "wer": 0.5,
      "cer": 0.1,
      "error_tags": [
        "BENIGN_ORTHOGRAPHIC_DRIFT"
      ],
      "tag_source": "researcher_annotated",
      "cis": 0.15,
      "wer_cis_divergence": -0.35,
      "regime": "BENIGN_SURFACE_DRIFT",
      "analytical_note": "Contraction expansion inflates WER to 0.50 (2 edits on 4 words) even though communicative impact is minimal (CIS = 0.15)."
    },
    {
      "item_id": "SURFACE_EXACT_MATCH_06",
      "source_suite": "Benign Surface Control (Controlled)",
      "provenance_type": "controlled_diagnostic_pair",
      "reference": "You've got this.",
      "hypothesis": "You've got this.",
      "model_label": "Diagnostic Control (Exact Preservation)",
      "word_count_ref": 3,
      "substitutions": 0,
      "deletions": 0,
      "insertions": 0,
      "wer": 0.0,
      "cer": 0.0,
      "error_tags": [],
      "tag_source": "researcher_annotated",
      "cis": 0.0,
      "wer_cis_divergence": 0.0,
      "regime": "FAITHFUL_PRESERVATION",
      "analytical_note": "Baseline reference where both lexical text and surface punctuation match cleanly."
    }
  ]
};
