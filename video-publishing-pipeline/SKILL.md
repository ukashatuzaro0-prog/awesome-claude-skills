---
name: video-publishing-pipeline
description: Publish finished videos from a Google Drive folder to YouTube, cut a vertical short for TikTok and Instagram Reels, and log every link in a Google Sheet, using the Composio CLI. Use when the user says "publish my videos", "run the publishing pipeline", "upload what's in Ready to Publish", or wants new Drive videos posted to YouTube/TikTok/Instagram.
---

# Video Publishing Pipeline

Drive folder → YouTube (full video) → vertical short → TikTok + Instagram Reels → log row in Google Sheets.

Runs on a machine where the Composio CLI is installed and logged in (`composio login`). Every
external action goes through `composio execute <TOOL_SLUG>`.

## Safety defaults (do not relax without the user saying so)

- **YouTube uploads are `private`** unless the video's metadata says `"youtube_privacy": "public"` or `"unlisted"`.
- **TikTok posts are `SELF_ONLY`** (only the creator can see them) unless metadata says `"tiktok_privacy": "PUBLIC_TO_EVERYONE"`.
- **Instagram has no private mode**, so a Reel is posted only when metadata has `"instagram": true`.
- A video with **no metadata file** is never published. Draft the metadata, save it next to the video and log the row as `needs review`.
- Never delete or overwrite anything in Drive. "Moving" a file means adding the `2 Published` parent and removing the `1 Ready to Publish` parent.
- If any step fails, log the error in the Sheet row, keep the video in `1 Ready to Publish`, and go on to the next video. Never retry an upload that may have gone through. Check the channel/account first (`YOUTUBE_LIST_CHANNEL_VIDEOS`, `TIKTOK_LIST_VIDEOS`) so nothing is posted twice.

## One-time setup

1. Install and log in:
   ```sh
   curl -fsSL https://composio.dev/install | sh
   composio login
   ```
2. Link the accounts (each opens a consent page in the browser):
   ```sh
   composio link googledrive
   composio link googlesheets
   composio link youtube
   composio link tiktok
   composio link instagram   # Instagram Business/Creator account linked to a Facebook Page
   ```
3. Create the Drive layout and log sheet if they don't exist. Look them up first with `GOOGLEDRIVE_FIND_FOLDER` and create only what's missing:
   ```
   Video Pipeline/
     1 Ready to Publish/   ← drop finished .mp4 files + optional <name>.json metadata here
     2 Published/
     3 Shorts/
   Video Publishing Log    ← Google Sheet, in the Video Pipeline folder
   ```
   - Folders: `GOOGLEDRIVE_CREATE_FOLDER`
   - Sheet: `GOOGLESHEETS_CREATE_GOOGLE_SHEET1`, then write this header row:
     `Date | File | Title | Status | YouTube URL | Short file | TikTok | Instagram | Notes`
4. Save the IDs in `~/.config/video-pipeline/config.json` so later runs skip the lookups:
   ```json
   { "ready_folder_id": "...", "published_folder_id": "...", "shorts_folder_id": "...", "log_sheet_id": "..." }
   ```

## Before calling any tool

Composio tool inputs change over time. **Before the first call to each slug in a run, check its input schema**
and build the arguments from that schema, not from memory:

```sh
composio execute YOUTUBE_UPLOAD_VIDEO --get-schema
```

The slugs this pipeline uses are listed in the table below. If one no longer exists, find its replacement with
`composio search "<what you need>"` and tell the user which slug you used instead.

| Step | Slug(s) |
|---|---|
| List new videos | `GOOGLEDRIVE_FIND_FILE` (parent = ready folder, mimeType contains `video/`) |
| Read metadata | `GOOGLEDRIVE_DOWNLOAD_FILE` on `<name>.json` |
| Download video | `GOOGLEDRIVE_DOWNLOAD_FILE` |
| YouTube upload | `YOUTUBE_UPLOAD_VIDEO` (large files: `YOUTUBE_MULTIPART_UPLOAD_VIDEO`), then `YOUTUBE_UPDATE_THUMBNAIL` if a thumbnail is given |
| Save short to Drive | `GOOGLEDRIVE_UPLOAD_FILE` (into `3 Shorts`) |
| TikTok | `TIKTOK_UPLOAD_VIDEO` → `TIKTOK_PUBLISH_VIDEO` → poll `TIKTOK_FETCH_PUBLISH_STATUS` |
| Instagram Reel | `INSTAGRAM_POST_IG_USER_MEDIA` (media_type `REELS`, public video URL) → poll `INSTAGRAM_GET_POST_STATUS` → `INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH` |
| Move to Published | `GOOGLEDRIVE_ADD_PARENT` + `GOOGLEDRIVE_DELETE_PARENT` |
| Log | `GOOGLESHEETS_CREATE_SPREADSHEET_ROW` (or the append-row slug the schema search returns) |

## Each run

Work in a temp directory such as `~/video-pipeline-work/<date>/`.

1. **Find new videos.** List video files in `1 Ready to Publish`. If there are none, say so and stop.
2. **Load metadata.** For `MyVideo.mp4`, look for `MyVideo.json` in the same folder (format: `templates/metadata.example.json`).
   - If it's missing: download the video, draft a title, description and tags from its content (the transcript if one is available, otherwise the file name). Upload `MyVideo.json` with `"approved": false`, log `needs review` and skip the video.
   - If `"approved"` is not `true`: log `needs review` and skip.
3. **Download** the video.
4. **YouTube.** Upload with title, description, tags, `categoryId` and privacy from the metadata (default `private`). Record `https://youtu.be/<id>`.
5. **Cut the short.** Run:
   ```sh
   scripts/make_short.sh input.mp4 output_short.mp4 --start <short.start> --duration <short.duration> --mode <short.mode>
   ```
   The defaults are start `0`, duration `45` and mode `blur`. `blur` keeps the whole frame over a blurred background; `crop` fills the frame from the centre. Max 60 s.
   Upload the short to `3 Shorts`.
6. **TikTok** (only if `"tiktok": true`, the default). Caption = `short.caption` or the title, plus hashtags. Privacy from metadata (default `SELF_ONLY`).
7. **Instagram Reel** (only if `"instagram": true`). The Graph API needs a publicly reachable video URL. If the schema accepts a file upload, use that. Otherwise tell the user Instagram needs a public URL and skip it; never make a Drive file public without asking.
8. **Move** the original video and its `.json` from `1 Ready to Publish` to `2 Published`. Do this only after YouTube succeeded.
9. **Log** one row per video: date, file, title, status (`published`, `partial` or `failed`), YouTube URL, short file link, TikTok and Instagram results, notes and errors.
10. **Report** a short table to the user: each video and where it went, with any skipped steps and why.

## Running it automatically

Locally, on a schedule (example: every 2 hours):
```sh
crontab -e
0 */2 * * * cd ~/awesome-claude-skills && claude -p "Run the video-publishing-pipeline skill" >> ~/video-pipeline.log 2>&1
```
Or inside a Claude Code session: `/loop 2h Run the video-publishing-pipeline skill`.
