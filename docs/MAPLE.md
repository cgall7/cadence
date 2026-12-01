# Sharing with Maple, only when you choose

This guide covers the earlier health journal at `/journal`.

Cadence now stores your journal on this device. It does not synchronize new entries to its hosted database, publish a journal feed, or send records to Maple automatically.

## Share a selected summary

1. Open Cadence and choose **Maple AI**.
2. Select the date and the categories you want to include.
3. Read the exact summary shown in the preview. Categories you leave out are not included.
4. Choose the share action and select Maple if it appears in the iPhone share sheet. Otherwise, copy the summary, open Maple yourself, and paste it into the conversation you choose.

Opening the sharing screen or changing its selections does not send anything. The copy action places the selected text on the system clipboard; it does not contact Maple. Sending or pasting the summary into Maple gives Maple that selected content. Once a recipient has received a summary, Cadence cannot retract it from that recipient or their conversation.

Maple remains responsible for how it processes text you choose to send. Cadence does not send your backup password, encryption key, entire journal, or integration credentials with a summary.

## What changed about MCP

The hosted `/mcp` server now exposes only `get_connection_info`, which explains this local-storage model. It cannot read or change your journal. The previous tools (`get_summary`, `list_entries`, `get_goals`, and all logging or goal-changing tools) are disabled, including for signed-in callers and previously issued Cadence access keys.

The old `scripts/maple-bridge.mjs` remains in source for compatibility/history, but it cannot restore journal access. No new remote journal keys can be issued. You do not need a Maple API key or a Site service-access token for the share/copy workflow.

An iPhone PWA is not an always-running MCP server. Maple cannot reach your phone's private database while Cadence is closed. This version intentionally uses review-and-share for each transfer.

## Local storage and encrypted backups

Your working journal is stored in IndexedDB on the device/browser where you use Cadence. The working database is not separately encrypted by the app. Password-protected backup files are encrypted before they leave the app; the password and key are not stored by Cadence or sent to its server.

Use a long, unique backup passphrase and keep it somewhere you can recover. Cadence cannot reset a forgotten backup password. Save encrypted backup files to a location you control, such as Files or your chosen drive, and periodically make a new backup. A backup is a snapshot at the time you create it.

Installing the app or requesting persistent storage does not create a backup. Clearing website data, losing the device, or storage eviction can remove the local journal. Another browser or installation may have a separate journal; encrypted backup and restore is the supported way to move it.

## Previous hosted records

The local version does not automatically pull old account records. Use the explicit import action in **Device & backups** if you used the earlier hosted version. It requires an internet connection and authentication to that private Site. Review the retrieved copy, then import it onto the device.

Importing does not silently delete the hosted copy. After preserving and checking your local journal and encrypted backup, you can explicitly delete the previous hosted copy. The removal uses the version you reviewed and requires typing `DELETE SERVER COPY`. It removes that account's hosted journal and old Cadence key, and cannot be undone on the server. Neither an old MCP key nor the retired state API can read that copy while it is retained.
