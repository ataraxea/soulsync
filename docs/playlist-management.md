# Advanced Playlist Management

## Frontend

- Playlist metadata editing.
- Visibility controls.
- Custom cover uploads.
- Catalog track search and pagination.
- Drag and drop track ordering.
- Keyboard and mobile friendly reorder buttons.
- Collaborator management.
- Owner and member specific actions.
- Playlist deletion and leaving confirmation.

## Cover endpoints

POST /api/v1/playlists/:id/cover
DELETE /api/v1/playlists/:id/cover

Uploads accept multipart/form-data with the cover field.

Only the playlist owner can upload or remove a cover.

Supported formats: JPEG, PNG and WebP.
Maximum input size: 5 MB.
Output: 512x512 WebP.

## Storage

Covers are stored locally under uploads/covers.
Uploaded files are excluded from Git.

Cover URLs are publicly accessible.
Playlist visibility protects playlist data, not image URLs.

Unused cover files require periodic garbage collection.

## Limitations

Playlist tracks currently use the independent local music catalog.
Spotify tracks are handled separately by the Spotify integration.

Metadata and cover changes are separate requests.
The API validates complete track orders before saving them.
Concurrent reorder operations use last-write-wins semantics.