# Voice Note Logger — Design (Problem 2)

## The problem
Edoofa runs one WhatsApp group per student. Mentors, students and parents drop
voice notes there all day. Nothing is searchable, so follow-ups and student
updates get lost. We need to capture each note, know which student and which
side it came from, transcribe it, summarise it, and log it to a Google Sheet the
ops team can read instead of listening to audio.

## Constraints
- **WhatsApp groups have no API.** The official WhatsApp Business API is 1:1 only
  and does not see group messages. This is the core problem, not a footnote.
- Ops team is non-technical — the day-to-day has to be zero-touch.
- Volume is high (2,500+ students) and grows, so it has to scale and not lose
  data when a downstream service hiccups.

## Working around the group-API limit
I connect a **linked device** using `whatsapp-web.js`, which speaks the same
protocol as WhatsApp Web. WhatsApp officially supports linked companion devices,
so a single number logs in once (scan a QR) and then receives every group
message — including voice notes — in real time. This does not need any group API
and does not touch the blocked Business API. It is the same mechanism a person
using WhatsApp Web relies on.

## Workflow
```
WhatsApp groups
      │  (linked device)
   capture.js ──► queue/pending/<id>.json  +  media/<id>.ogg
      │              (voice note + who/which student, nothing else)
   worker.js ──► transcribe (Whisper, local) ──► summarise (LLM) ──► Google Sheet
                        │ ok → queue/done      │ error → queue/failed (retry)
```

Two processes on purpose. **Capture** only downloads the note and writes a job to
disk, so ingestion never blocks on transcription or the network. **Worker** drains
the queue one job at a time. If Whisper, the LLM, or Sheets fails, the job moves
to `queue/failed` and can be reprocessed — a voice note is never dropped.

**Mapping to a student:** each group is named `EDO#### - Name`, so the student ID
is pulled straight from the group name, with a `students.csv` group-ID lookup as
fallback.

**Who sent it:** the sender's number is checked against `team.txt` (the Edoofa
numbers). In list → *Edoofa Team*, otherwise → *Student/Parent*.

**Summary (AI):** an LLM produces the summary and action items through a small
provider router (Groq → Cerebras → OpenRouter → Gemini). It rotates to the next
provider on any failure or rate limit, and if all are down it falls back to a
rule-based summary — so a note is always logged, never dropped.

**Sequential numbering:** for each student per day, seq = existing notes that day
+ 1, ordered by the note's own send time — so mixed-order arrivals still number
correctly.

**Sheet columns:** Logged At, Date, Seq, Student ID, Student Name, Group, Sender
Type, Sender Number, Duration, Transcript, Summary, Action Items, Audio File,
Message ID.

## Assumptions
- One WhatsApp group per student, named with the EDO id. If names aren't clean,
  the `students.csv` fallback covers it.
- Edoofa team numbers are known and maintained in `team.txt`.
- Transcription/LLM/storage are free-tier per the brief; Whisper runs locally so
  cost is genuinely zero and it works offline.

## Prototype vs production
| Area | Prototype (this) | Production |
|------|------------------|-----------|
| Queue | files in `queue/` | Redis / a real broker + dead-letter queue |
| Store | Google Sheet | Sheet stays as the read view, backed by Postgres |
| Sessions | one linked number | pool of numbers so no single device is a bottleneck |
| Failed jobs | manual re-drop | auto retry with backoff + alert |
| Roster/team | CSV + txt | synced from the CRM |

**Known manual bits:** the linked device needs a QR re-scan if the session drops.
In production: run headless, watch for disconnect, and alert ops to re-scan — the
queue keeps buffering meanwhile, so no data is lost during a reconnect.
