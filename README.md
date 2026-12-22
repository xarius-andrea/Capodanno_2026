# Capodanno 2026

Static Firebase Realtime Database app for the public event page and payment administration.

## Access model

- The public page lets anonymous visitors add participants and edit food and alcohol entries.
- `admin.html` uses a password check in client-side JavaScript. Set `ADMIN_GATE_PASSWORD` in that file before use. The admin page manages participant payments and publishes/deletes homepage updates.
- The password check is only a visual gate: it can be found or bypassed. Anonymous users can edit participant payment fields, delete participants, and publish or delete updates, so do not rely on it to protect the data.
- The database allows public reads and anonymous edits/deletions of participant records and updates. Anyone who reaches the database can make those changes.
- No Cloud Function or Firebase Secret is needed. Anonymous Authentication must be enabled.

## Firebase setup

1. Make sure Firebase Authentication has the Anonymous provider enabled. The project configuration is in `index.html` and `admin.html`; `.firebaserc` selects `capodanno-c2669`.
2. Before deploying database rules, inspect the rules currently configured in the Firebase console. `database.rules.json` is a proposed complete ruleset; merge existing requirements before deployment because deploying it replaces the currently deployed rules. The `updates` path must be included in the deployed rules for publishing announcements to work.
3. Serve both HTML files over HTTPS (for example, Firebase Hosting or the existing static host). Open `admin.html` to manage participant payments. The public participant page remains `index.html`.

garcon porcodio
