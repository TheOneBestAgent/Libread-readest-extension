/**
 * LibRead.com Source Extension for Readest
 * 
 * This source connects to libread.com's API endpoints to fetch
 * novels, chapters, and content for the Readest reader app.
 */

const BASE_URL = 'https://libread.com';

/**
 * Parse novel list from libread.com search or browse pages
 */
function parseNovelList(html) {
    const novels = [];
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    // Find novel cards
    const novelCards = doc.querySelectorAll('.novel-card, .novel-item, .book-card, .grid-item');
    
    novelCards.forEach(card => {
        try {
            // Try multiple selectors for robustness
            const titleEl = card.querySelector('.title, .novel-title, h3, h4');
            const authorEl = card.querySelector('.author, .novel-author, .author-name');
            const coverEl = card.querySelector('.cover, .novel-cover, img');
            const descEl = card.querySelector('.description, .novel-desc, .desc');
            const statusEl = card.querySelector('.status, .badge, .tag');
            const ratingEl = card.querySelector('.rating, .score, .stars');
            const genreEl = card.querySelector('.genre, .category, .tag-category');
            const linkEl = card.querySelector('a');
            
            if (!titleEl || !linkEl) return;
            
            // Extract novel ID from URL
            const href = linkEl.getAttribute('href') || '';
            const novelIdMatch = href.match(/novel\/([a-zA-Z0-9_-]+)/);
            const novelId = novelIdMatch ? novelIdMatch[1] : href;
            
            novels.push({
                id: novelId,
                title: titleEl.textContent?.trim() || '',
                author: authorEl?.textContent?.trim() || 'Unknown',
                coverUrl: coverEl?.getAttribute('src') || coverEl?.getAttribute('data-src') || null,
                description: descEl?.textContent?.trim() || '',
                genre: genreEl?.textContent?.trim() || null,
                status: parseStatus(statusEl?.textContent || ''),
                rating: parseRating(ratingEl?.textContent || '0'),
                url: href,
                chapters: 0 // Will be updated when fetching details
            });
        } catch (error) {
            console.error('Error parsing novel card:', error);
        }
    });
    
    return novels;
}

/**
 * Parse status string
 */
function parseStatus(statusText) {
    const status = statusText.toLowerCase();
    if (status.includes('ongoing') || status.includes('incomplete') || status.includes('连载中')) {
        return 'ongoing';
    } else if (status.includes('completed') || status.includes('finished') || status.includes('完结')) {
        return 'completed';
    }
    return 'unknown';
}

/**
 * Parse rating string
 */
function parseRating(ratingText) {
    const match = ratingText.match(/(\d+(?:\.\d+)?)/);
    return match ? parseFloat(match[1]) : 0;
}

/**
 * Fetch novel details including chapter list
 * Uses the hidden API endpoint for faster loading
 */
async function fetchChapterList(novelId) {
    try {
        const formData = new FormData();
        formData.append('aid', novelId);
        
        const response = await fetch(`${BASE_URL}/api/chapterlist.php`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error('API returned failure');
        }
        
        // Parse chapter list from API response
        const chapters = (result.data.chapters || []).map(chapter => ({
            id: chapter.cid,
            title: chapter.title,
            index: chapter.index,
            url: `${BASE_URL}/chapter/${chapter.cid}`,
            novelId: novelId
        }));
        
        return {
            success: true,
            chapters: chapters
        };
    } catch (error) {
        console.error('Error fetching chapter list:', error);
        
        // Fallback: try parsing from page
        return await parseChapterListFromPage(novelId);
    }
}

/**
 * Fallback: parse chapter list from novel page
 */
async function parseChapterListFromPage(novelId) {
    try {
        const response = await fetch(`${BASE_URL}/novel/${novelId}`);
        const html = await response.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        const chapters = [];
        const chapterItems = doc.querySelectorAll('.chapter-item, .chapter-row, .chapter-list-item');
        
        chapterItems.forEach((item, index) => {
            const titleEl = item.querySelector('.title, a');
            const linkEl = item.querySelector('a');
            const cidMatch = linkEl?.getAttribute('href')?.match(/chapter\/([a-zA-Z0-9_-]+)/);
            
            if (titleEl && cidMatch) {
                chapters.push({
                    id: cidMatch[1],
                    title: titleEl.textContent?.trim() || `Chapter ${index + 1}`,
                    index: index + 1,
                    url: linkEl?.getAttribute('href') || `${BASE_URL}/chapter/${cidMatch[1]}`,
                    novelId: novelId
                });
            }
        });
        
        return {
            success: true,
            chapters: chapters
        };
    } catch (error) {
        console.error('Error parsing chapter list from page:', error);
        return {
            success: false,
            chapters: []
        };
    }
}

/**
 * Fetch chapter content
 * Uses the hidden API endpoint
 */
async function fetchChapter(chapterId, novelId) {
    try {
        const formData = new FormData();
        formData.append('cid', chapterId);
        
        const response = await fetch(`${BASE_URL}/api/chapter.php`, {
            method: 'POST',
            body: formData
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        if (!result.success) {
            throw new Error('API returned failure');
        }
        
        return {
            success: true,
            title: result.data.title || '',
            content: cleanContent(result.data.content || ''),
            prevChapter: result.data.prevChapter || null,
            nextChapter: result.data.nextChapter || null
        };
    } catch (error) {
        console.error('Error fetching chapter:', error);
        
        // Fallback: try parsing from page
        return await parseChapterFromPage(chapterId, novelId);
    }
}

/**
 * Fallback: parse chapter content from page
 */
async function parseChapterFromPage(chapterId, novelId) {
    try {
        const response = await fetch(`${BASE_URL}/chapter/${chapterId}`);
        const html = await response.text();
        const parser = new DOMParser();
        const doc = parser.parseFromString(html, 'text/html');
        
        const contentEl = doc.querySelector('.content, .chapter-content, #chapter-content, .article-content');
        const titleEl = doc.querySelector('.chapter-title, h1, h2');
        const prevEl = doc.querySelector('.prev-chapter, .previous-chapter a');
        const nextEl = doc.querySelector('.next-chapter, .next-chapter a');
        
        return {
            success: true,
            title: titleEl?.textContent?.trim() || 'Chapter',
            content: cleanContent(contentEl?.innerHTML || ''),
            prevChapter: prevEl?.getAttribute('href')?.match(/chapter\/([a-zA-Z0-9_-]+)/)?.[1] || null,
            nextChapter: nextEl?.getAttribute('href')?.match(/chapter\/([a-zA-Z0-9_-]+)/)?.[1] || null
        };
    } catch (error) {
        console.error('Error parsing chapter from page:', error);
        return {
            success: false,
            title: 'Error',
            content: 'Failed to load chapter content.',
            prevChapter: null,
            nextChapter: null
        };
    }
}

/**
 * Clean chapter content
 * Remove unwanted elements and clean up HTML
 */
function cleanContent(html) {
    // Create a temporary element to parse and clean
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    
    // Remove scripts, styles, ads
    const unwanted = doc.querySelectorAll('script, style, .ad, .advertisement, .sidebar, .footer');
    unwanted.forEach(el => el.remove());
    
    let content = doc.body?.innerHTML || html;
    
    // Clean up empty paragraphs
    content = content.replace(/<p>\s*<\/p>/g, '');
    content = content.replace(/<div>\s*<\/div>/g, '');
    
    // Basic formatting cleanup
    content = content.replace(/\n\s*\n\s*\n/g, '\n\n');
    
    return content;
}

/**
 * Search novels
 */
async function searchNovels(query) {
    try {
        const searchUrl = `${BASE_URL}/search?q=${encodeURIComponent(query)}`;
        const response = await fetch(searchUrl);
        
        if (!response.ok) {
            throw new Error(`Search failed: ${response.status}`);
        }
        
        const html = await response.text();
        const novels = parseNovelList(html);
        
        return {
            success: true,
            novels: novels
        };
    } catch (error) {
        console.error('Search error:', error);
        return {
            success: false,
            novels: []
        };
    }
}

/**
 * Get latest/popular novels
 */
async function getNovels(type = 'latest') {
    try {
        // Try different endpoints for different listing types
        let url = BASE_URL;
        if (type === 'popular') {
            url = `${BASE_URL}/popular`;
        } else if (type === 'completed') {
            url = `${BASE_URL}/completed`;
        } else if (type === 'genre') {
            url = `${BASE_URL}/genre/all`;
        }
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error(`Fetch failed: ${response.status}`);
        }
        
        const html = await response.text();
        const novels = parseNovelList(html);
        
        return {
            success: true,
            novels: novels
        };
    } catch (error) {
        console.error('Get novels error:', error);
        return {
            success: false,
            novels: []
        };
    }
}

// Export functions for Readest extension system
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        parseNovelList,
        fetchChapterList,
        fetchChapter,
        searchNovels,
        getNovels
    };
}
