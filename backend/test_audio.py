import os
from app.agents.speech_to_text import decode_to_wav, transcribe_wav, tag_speakers, probe_duration
from app.utils.stt_utils import dedupe_segments, segment_confidence, split_segments_by_word_gaps
from app.agents.llm_client import get_llm
from app.core.config import settings

# Path to test audio file
AUDIO_FILE_PATH = r"C:\Users\hp\Downloads\ms1.mp3"
WAV_TEMP = "temp_16k.wav"


def main():
    if not os.path.exists(AUDIO_FILE_PATH):
        print(f"Error: Audio file not found at {AUDIO_FILE_PATH}")
        return

    print("==================================================")
    print("      MSFINCAP AGENT 1 (STT) COMPLETE TEST       ")
    print("==================================================")

    # 1. Decode Audio
    print("\n[Step 1/4] Decoding audio to 16kHz mono WAV...")
    decode_to_wav(AUDIO_FILE_PATH, WAV_TEMP)
    duration = probe_duration(WAV_TEMP)
    print(f"  └─ Audio duration: {duration:.2f} seconds")

    # 2. Transcribe
    print("\n[Step 2/4] Running faster-whisper transcription...")
    segs, language = transcribe_wav(WAV_TEMP, language=None)
    segs = dedupe_segments(segs)
    segs = split_segments_by_word_gaps(segs, min_gap_sec=0.7)
    print(f"  └─ Detected Language: {language}")
    print(f"  └─ Total Segments Extracted: {len(segs)}")

    # 3. Speaker Tagging (LLM / Heuristic Fallback)
    print("\n[Step 3/4] Running Speaker Identification (Officer vs Borrower)...")
    llm = get_llm()
    segs, speakers = tag_speakers(llm, segs)

    # 4. Calculate Confidence & Display Complete Results
    print("\n[Step 4/4] Outputting Processed Transcript...")
    print("=" * 75)

    compiled_transcript = []

    for seq, (seg, spk) in enumerate(zip(segs, speakers)):
        conf, min_w = segment_confidence(seg.get("words", []), seg.get("avg_logprob"))
        is_low_conf = conf < settings.low_conf_threshold

        spk_label = f"[{spk.upper()}]".ljust(11)
        time_label = f"({seg['start']:.1f}s -> {seg['end']:.1f}s)"
        conf_label = f"Conf: {conf * 100:.1f}%"
        flag = " [LOW CONFIDENCE - REQUIRES RECONFIRMATION]" if is_low_conf else ""

        print(f"Segment #{seq + 1:02d} | {spk_label} {time_label} | {conf_label}{flag}")
        print(f"  Text: \"{seg['text']}\"\n")

        compiled_transcript.append(f"[{spk}] {seg['text']}")

    print("=" * 75)
    print("COMPILED DB TRANSCRIPT FORMAT (Stored in pd_sessions.transcript_raw):")
    print("-" * 75)
    print("\n".join(compiled_transcript))
    print("=" * 75)

    # Cleanup temporary WAV file
    if os.path.exists(WAV_TEMP):
        os.remove(WAV_TEMP)


if __name__ == "__main__":
    main()
