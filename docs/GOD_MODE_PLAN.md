# God mode plan

Status: draft for approval, 2026-12-04. Nothing here is built.

## What God mode should be

One place where you tell a companion what you need, and it knows enough about your day to answer,
can use every tool the app has to do it, and asks before it does anything you cannot take back.

Chat answers questions. God mode should do three more things:

1. Start every conversation already knowing today: what is due, what is coming up, what you did.
2. Act: tools, connectors, skills, tasks on the computer.
3. Show up on its own at the times you set, and never act on its own without your approval.

## Where it stands today

From reading the code; none of this was run.

| Area | Today |
|---|---|
| Tools | God turns already get the same built-in and Windows tools as Chat, including web and computer tasks. |
| Controls | Connectors, Skills, image, video, project and model controls are hidden on the God screen. Connectors follow a Chat setting you cannot see from there. |
| Approval | From the desktop, tools act without asking, including sending mail and driving the computer. |
| Your day | God is given nothing (`context: () => ''`). |
| To-dos | Real, but only ones typed by hand or suggested. No due dates are ever set. |
| Notes | Real Markdown files. No chat tool can read them. |
| Calendar | The app's calendar table is never written, so it is always empty. |
| Outlook | Calendar, reminder and mail tools need classic Outlook. This PC has only the new Outlook, so they cannot work here. |
| Meetings | On Windows nothing records audio or writes a transcript. |
| Journal, day plan | Never generated in normal use. |
| Routines | No tools, no data, no notification. Skipped if the app is not running at that exact minute. |
| Settings | Morning brief time, meeting prep, proactive and wake word are saved and used nowhere. Rules have no editor. |
| Voice | Speech to text and text to speech exist. God turns voice mode off. No wake word detection. |

## Approaches

| | What it means | For | Against |
|---|---|---|---|
| **A. Hands first, then eyes, then clock** (recommended) | Tools and approval, then day data, then proactive, then voice | Each stage is useful alone; safety comes before anything runs unattended | The morning brief arrives third |
| B. Proactive first | Brief and reminders first | Visible quickly | Little to say: the data is mostly empty, and unattended runs would come before approval |
| C. Voice first | Talk to God | Striking | Same companion that knows nothing; the largest build |

## Stages

### 1. Hands: full tools, with approval

- Show Connectors, Skills, image, video, model and project controls on the God screen.
- Connectors on by default in God, with the switch visible. Tools you switched off stay off.
- Reading runs at once. Anything that sends, creates, changes or deletes outside the app, or drives
  the browser or computer, waits for your approval, using the existing approval queue.
- Approval shows in the God chat, not only under Actions.
- A routine's **Run** button follows the same rule.

Done when: every Chat capability is reachable from God, and a request to send an email stays pending
until you approve it.

### 2. Eyes: your day

- A short "today" note given to every God turn: date and time, next events, open tasks, and plainly
  "calendar not connected" when there is none, so an empty list is not read as a free day.
- New tools: read the day, search and read notes, add and finish to-dos (with due dates), append to
  a note.
- Calendar from a private calendar link (ICS), read-only. Google Calendar and Outlook.com both give
  one. The link stays on this PC.
- Use the same "today" source for the Day screen so they agree.

Done when: "what do I have today?" answers from your real calendar and tasks.

### 3. Clock: God shows up on its own

- Morning brief and meeting prep fire at the times you set, with a Windows notification that opens
  the chat.
- Routines get the day data and read-only tools. Anything else they want to do is queued for you.
- A missed run happens when the app next starts, once, if still the same day.
- Edit routines and rules in settings; show or remove the settings that do nothing.

Limit: Windows closes the app when its last window closes, so nothing fires while it is closed.
Running from the tray would be a separate choice.

Done when: a brief set for 08:30 appears, with real content, and nothing was changed without approval.

### 4. Voice

- Voice mode in God: press to talk, spoken replies, each god keeping its manner.
- Wake word only after that, as its own decision: it needs an always-listening detector that does
  not exist yet. Until then the wake word setting should be removed.

### Left out

- Meeting recording and transcripts on Windows: a project of its own.
- Screen history in the brief: capture is paused at every launch and has no text.
- Reading your mail: only through a connector you add.

## What needs your answer

1. **Approval:** ask before outward actions (recommended), or keep acting at once as Chat does?
2. **Calendar:** private calendar link (recommended), a connector, or skip calendar for now?
3. **Voice:** include push to talk (recommended last), wake word too, or neither?

## Checks for every stage

Tests first for new behaviour, lint and typecheck, a live run in a separate test copy with a local
model, and a rebuild of the installed app. Small models may not pick tools reliably; each stage is
checked with MiniCPM5 2B, and what fails is reported.
