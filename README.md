# LibRead Source for Readest

This extension adds libread.com as a source to Readest (readest/readest).

## Features

- ✅ Search novels on libread.com
- ✅ Fetch novel metadata (title, author, cover, description)
- ✅ Fetch chapter list for each novel
- ✅ Fetch chapter content
- ✅ Support for ongoing/completed status
- ✅ Genre filtering

## Installation

1. **Clone Readest repository:**
```bash
git clone https://github.com/readest/readest.git
cd readest
```

2. **Add this extension:**
```bash
# Create extensions directory if it doesn't exist
mkdir -p extensions

# Clone this extension
git clone https://github.com/TheOneBestAgent/libread-readest-extension.git extensions/libread
```

3. **Enable the source:**
- Open Readest app
- Go to Settings → Sources
- Tap the + icon to add source
- Select "Add from URL" or "Add from File"
- Navigate to `extensions/libread` folder
- Select `libread.json` manifest file
- Save and refresh sources

## Extension Format

The extension uses Readest's source manifest format:

```json
{
    "id": "libread-com",
    "name": "LibRead.com",
    "version": "1.0.0",
    "description": "Source for libread.com novels",
    "author": "TheOneBestAgent",
    "language": "en",
    "url": "https://libread.com",
    "icon": "https://libread.com/favicon.ico",
    "searchUrl": "https://libread.com/search?q={query}",
    "novelUrl": "https://libread.com/novel/{novelId}",
    "supportsSearch": true,
    "supportsLatest": true,
    "supportsPopular": true,
    "supportsCompleted": true,
    "supportsGenre": true,
    "api": {
        "type": "http",
        "baseUrl": "https://libread.com",
        "chapterListEndpoint": "/api/chapterlist.php",
        "chapterEndpoint": "/api/chapter.php",
        "requiresAuth": false
    }
}
```

## API Implementation

### Novel List

Fetches novels from libread.com home page or search results.

**Endpoint:** `GET https://libread.com/search?q={query}` (search) or parse home page

**Response:**
```json
{
    "novels": [
        {
            "id": "string",
            "title": "string",
            "author": "string",
            "coverUrl": "string",
            "description": "string",
            "genre": "string",
            "status": "ongoing" | "completed",
            "chapters": 123,
            "rating": 4.5
        }
    ]
}
```

### Chapter List

Fetches the list of chapters for a specific novel.

**Endpoint:** `POST https://libread.com/api/chapterlist.php`

**Request:**
```json
{
    "aid": "123"
}
```

**Response:**
```json
{
    "success": true,
    "data": {
        "chapters": [
            {
                "cid": "456",
                "title": "Chapter 1",
                "index": 1
            },
            {
                "cid": "457",
                "title": "Chapter 2",
                "index": 2
            }
        ]
    }
}
```

### Chapter Content

Fetches the content of a specific chapter.

**Endpoint:** `POST https://libread.com/api/chapter.php`

**Request:**
```json
{
    "cid": "456"
}
```

**Response:**
```json
{
    "success": true,
    "data": {
        "title": "Chapter 1",
        "content": "<p>Chapter content here...</p>",
        "prevChapter": "455",
        "nextChapter": "457"
    }
}
```

## Usage in Readest

Once installed:

1. **Search for novels:**
   - Go to Sources → Select "LibRead.com"
   - Type in search box and hit Enter

2. **Browse novels:**
   - View latest, popular, or completed novels
   - Filter by genre

3. **Read chapters:**
   - Tap on a novel to view chapters
   - Tap on a chapter to start reading
   - All progress is synced across devices (Readest sync feature)

## Development

To modify or improve this extension:

1. Clone the extension repository
2. Make your changes to `index.js` (source implementation)
3. Test with Readest by reloading the source
4. Submit a pull request to this repository

## Contributing

Contributions are welcome! Please:

- Test changes thoroughly before submitting
- Follow Readest's extension guidelines
- Document any breaking changes
- Keep the code clean and well-commented

## License

This extension is open source and follows the license of the Readest project.

## Notes

- This extension uses libread.com's hidden API endpoints for faster performance
- No authentication is required
- Rate limiting may apply (be conservative with requests)
- Content is fetched directly from libread.com — not cached or distributed by this extension

## Acknowledgments

- Source: [libread.com](https://libread.com)
- Extension system: [Readest](https://github.com/readest/readest)
- Inspiration: [QuickNovel](https://github.com/LagradOst/QuickNovel) LibReadProvider
