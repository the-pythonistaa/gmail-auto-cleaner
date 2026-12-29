# Gmail Auto Cleaner

A free script that moves old promotional emails to Trash once a week. It runs inside your own Google account, so your email never goes to anyone else.

**No coding needed.** Setup is copy, paste and two clicks of Run.

> **Early version.** This is new, so please read the preview carefully before you start it. If you can, try it on a spare Gmail account first.

## What it does

- Cleans **promotions older than 30 days**. Social emails, old OTP codes and senders you choose are optional, and off to begin with.
- Clears a big backlog in short rounds, then runs **once a week**.
- Shows you a **preview** first. It won't start until you've run one.
- Moves emails to **Trash**, where Gmail keeps them for 30 days.

## What it never deletes

- Anything in your **Primary** tab
- **Starred** or **important** emails
- Emails with **attachments**
- **Conversations** with more than one message
- Emails that look like **receipts, invoices, bookings or security alerts**
- Anything you label **Keep**, plus all other mail from that sender

No filter is perfect, so check the preview, and look through Trash now and then.

## Set it up

Use a computer, not a phone.

1. Open [script.google.com](https://script.google.com) and sign in with the Gmail account you want to clean.
2. Click **New project**. Delete the few lines of code already there.
3. Open [Code.gs](Code.gs), copy everything, and paste it into the project. Click **Save**.
4. In the dropdown at the top, choose **preview** and click **Run**.
5. Google will ask for permission (see below). After that, the log lists what *would* be deleted. Nothing is deleted yet.
6. If the list looks right, choose **start** and click **Run**. You only do this once.

To switch it off, choose **stop** and click **Run**.

### About Google's warning

You may see **"Google hasn't verified this app"**. That's because the script is your own private copy, not an app from a store. To continue, click **Advanced**, then **Go to (project name)**.

The permission is broad: it lets the script read, change and delete your Gmail. The script only searches, adds the Keep label to your label list, and moves emails to Trash. Please read the code, or ask someone you trust to read it, before you allow it. Never paste in a version from somewhere you don't trust.

You can remove the permission at any time at [myaccount.google.com/connections](https://myaccount.google.com/connections).

## Change the settings

Everything you can change is at the top of the script, under `SETTINGS`.

| To do this | Change this |
|---|---|
| Clean social emails too | `social: { on: true, ...` |
| Delete promotions sooner or later | the number in `promotions: { on: true, olderThanDays: 30 }` |
| Always clean certain senders | add them to `junkSenders`, and set `on: true` |
| Never delete a sender | add them to `keepSenders`, or use the **Keep** label |
| Run on another day | `day: 'SATURDAY'` |

After any change, click **Save**, then run **preview** and **start** again.

## Questions

**It says "Service invoked too many times for one day".**
That's Google's daily limit for scripts, not a fault. If the cleaner is already on, it retries by itself. If you see it during setup, try again the next day.

**How long does the first clean-up take?**
With tens of thousands of old emails, expect a week or more. Free Gmail accounts have [daily script limits](https://developers.google.com/apps-script/guides/services/quotas).

**How do I get an email back?**
Open Trash in Gmail, and move it to your inbox within 30 days. Add the **Keep** label to protect that sender in future.

**Will it stop new junk arriving?**
No. For that, use **Manage subscriptions** in Gmail's left menu.

## Feedback

Found a problem, or got stuck during setup? [Open an issue](https://github.com/the-pythonistaa/gmail-auto-cleaner/issues/new) and say:

- what you were doing (preview, start or something else)
- what the log said
- what you expected to happen

Please remove email addresses, subjects, OTPs and other personal details before you post a log or screenshot. Issues are public.

## Licence

[MIT](LICENSE). Free to use, change and share. It comes with no warranty, and you use it at your own risk.

This project isn't connected to or endorsed by Google.
