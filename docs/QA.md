# Design and journey verification — 2026-10-30

This guide covers the earlier health journal at `/journal`.

63 automated checks cover data validation and decimal totals, calendar and unit conversion, encrypted backup tampering and wrong passwords, privacy endpoints, legacy migration isolation and rollback, and service-worker preparation/update/offline behavior. TypeScript and the production build pass.

Browser walkthroughs used synthetic local journals. Checked first-run setup, library portions, custom foods, delete and undo, water correction, activity logging, weight check-ins and unit changes, goals and habits, date navigation, keyboard focus in dialogs, backup download, wrong-password errors, restore consent and replacement, cross-window conflict handling, and Maple consent reset when the preview changes. No health records were sent to Maple.

Responsive checks covered 320 px and 375 px phone layouts and a 1707 px desktop. The latest production build was prepared offline, the preview server stopped, and the app reloaded to verify that local changes persist without the server.

These checks do not guarantee the absence of every bug. A physical iPhone Home Screen installation, iOS Files/share-sheet behavior, VoiceOver, and long-term storage eviction still require device-level validation.
