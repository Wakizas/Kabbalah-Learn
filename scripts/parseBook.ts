/**
 * Parse Book HTML Script
 * 
 * Reads the HTML file from the upload directory, parses out chapters,
 * removes ad divs and other noise, and generates JSON data files.
 * 
 * Usage: bun run scripts/parseBook.ts
 */

import * as fs from 'fs';
import * as path from 'path';

const UPLOAD_DIR = path.join(__dirname, '..', 'upload');
const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'data');

// Chapter definitions from the table of contents
const CHAPTER_DEFS = [
  { number: 'I', title: "DE L'HOMME A DIEU: LA NOTION DE HIÉRARCHIE" },
  { number: 'II', title: "PRÉSENTATION DE L'ARBRE SÉPHIROTIQUE" },
  { number: 'III', title: 'LES HIÉRARCHIES ANGÉLIQUES' },
  { number: 'IV', title: 'LES NOMS DE DIEU' },
  { number: 'V', title: 'LES SEPHIROT DU PILIER CENTRAL' },
  { number: 'VI', title: 'AIN SOPH AUR : LUMIERE SANS FIN' },
  { number: 'VII', title: "LA MATIÈRE DE L'UNIVERS: LA LUMIÈRE" },
  { number: 'VIII', title: "« LORSQUE L'ÉTERNEL A TRACÉ UN CERCLE À LA SURFACE DE L'ABÎME »" },
  { number: 'IX', title: "« LE ROYAUME DE DIEU EST SEMBLABLE À UN GRAIN DE SÉNEVÉ »" },
  { number: 'X', title: 'LA FAMILLE COSMIQUE ET LE MYSTÈRE DE LA SAINTE TRINITÉ' },
  { number: 'XI', title: "LE CORPS D'ADAM KADMON" },
  { number: 'XII', title: 'MALHOUTH, IÉSOD, HOD, TIPHÉRETH' },
  { number: 'XIII', title: "L'ARBRE SÉPHIROTIQUE, SYMBOLE DE LA SYNARCHIE" },
  { number: 'XIV', title: 'IÉSOD: LES FONDEMENTS DE LA VIE SPIRITUELLE' },
  { number: 'XV', title: 'BINAH', subChapters: [
    { letter: 'A', title: 'LES LOIS DE LA DESTINÉE' },
    { letter: 'B', title: 'LE TERRITOIRE DE LA STABILITÉ' },
  ]},
  { number: 'XVI', title: 'HOHMAH : LE VERBE CREATEUR' },
  { number: 'XVII', title: 'IÉSOD, TIPHÉRETH, KÉTHER: LA SUBLIMATION DE LA FORCE SEXUELLE' },
  { number: 'XVIII', title: 'LA PRIÈRE DE SALOMON' },
];

function cleanHtml(html: string): string {
  // Remove ad wrappers
  html = html.replace(/<div class="wordads-ad-wrapper[^"]*">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g, '');
  // Remove footnotes markers
  html = html.replace(/\[\d+\]/g, '');
  // Remove extra whitespace
  html = html.replace(/\s+/g, ' ').trim();
  return html;
}

function extractContentBetweenMarkers(html: string, startPattern: string, endPattern: string): string {
  const startIdx = html.indexOf(startPattern);
  const endIdx = endPattern ? html.indexOf(endPattern, startIdx + startPattern.length) : html.length;
  if (startIdx === -1) return '';
  return html.substring(startIdx, endIdx === -1 ? html.length : endIdx);
}

function parseBook() {
  // Find the HTML file in upload directory
  const files = fs.readdirSync(UPLOAD_DIR);
  const htmlFile = files.find(f => f.endsWith('.html'));
  if (!htmlFile) {
    console.error('No HTML file found in upload directory');
    process.exit(1);
  }

  const htmlContent = fs.readFileSync(path.join(UPLOAD_DIR, htmlFile), 'utf-8');
  
  // Extract entry-content div
  const contentMatch = htmlContent.match(/<div class="entry-content">([\s\S]*?)<\/div>\s*<!-- .entry-content -->/);
  if (!contentMatch) {
    console.error('Could not find entry-content div');
    process.exit(1);
  }

  let content = contentMatch[1];

  // Remove ad wrappers
  content = content.replace(/<div class="wordads-ad-wrapper[^"]*">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g, '');
  
  // Remove share buttons and post-flair
  content = content.replace(/<div id="jp-post-flair"[\s\S]*$/g, '');
  
  // Remove the copyright/table of contents preamble (everything before Chapter I)
  const chapter1Match = content.match(/<p><strong>I<\/strong><\/p>/);
  if (chapter1Match) {
    const idx = content.indexOf(chapter1Match[0]);
    content = content.substring(idx);
  }

  // Split into paragraphs
  const paragraphs = content.match(/<p>[\s\S]*?<\/p>/g) || [];
  
  // Build chapters by identifying chapter markers
  interface ParsedChapter {
    number: string;
    title: string;
    content: string;
    parentId: number | null;
    order: number;
  }

  const chapters: ParsedChapter[] = [];
  let currentChapter: ParsedChapter | null = null;
  let currentParentId: number | null = null;
  let order = 1;
  let id = 1;

  // Roman numeral pattern
  const romanPattern = /^(I{1,3}|IV|V|VI{0,3}|IX|X{1,3}V?I{0,3}|XVIII)$/;
  
  for (let i = 0; i < paragraphs.length; i++) {
    const p = paragraphs[i];
    const text = p.replace(/<[^>]+>/g, '').trim();
    
    // Check for chapter number marker (e.g., <p>I</p> or <p><strong>I</strong></p>)
    const isRomanNumeral = romanPattern.test(text);
    
    if (isRomanNumeral) {
      // Save previous chapter
      if (currentChapter) {
        chapters.push(currentChapter);
      }
      
      // Find matching chapter definition
      const def = CHAPTER_DEFS.find(d => d.number === text);
      if (def) {
        currentChapter = {
          number: def.number,
          title: def.title,
          content: '',
          parentId: null,
          order: order++,
        };
        currentParentId = id;
        id++;
      }
      continue;
    }
    
    // Check for sub-chapter markers (XV BINAH A. LES LOIS DE LA DESTINÉE)
    if (text.startsWith('XV BINAH') || text.includes('A. LES LOIS') || text.includes('B. LE TERRITOIRE')) {
      if (currentChapter) {
        chapters.push(currentChapter);
      }
      
      if (text.includes('A.') || text.startsWith('A.')) {
        currentChapter = {
          number: 'XV-A',
          title: 'LES LOIS DE LA DESTINÉE',
          content: '',
          parentId: currentParentId,
          order: order++,
        };
      } else if (text.includes('B.')) {
        currentChapter = {
          number: 'XV-B',
          title: 'LE TERRITOIRE DE LA STABILITÉ',
          content: '',
          parentId: currentParentId,
          order: order++,
        };
      }
      id++;
      continue;
    }
    
    // Add content to current chapter
    if (currentChapter) {
      currentChapter.content += p + '\n';
    }
  }
  
  // Don't forget the last chapter
  if (currentChapter) {
    chapters.push(currentChapter);
  }

  // Clean up chapter content
  for (const ch of chapters) {
    ch.content = cleanHtml(ch.content);
  }

  return chapters;
}

// Run the parser
const parsed = parseBook();
console.log(`Parsed ${parsed.length} chapters`);
for (const ch of parsed) {
  console.log(`  ${ch.number}: ${ch.title} (${ch.content.length} chars)`);
}

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Write chapters.json
const chaptersJson = parsed.map((ch, idx) => ({
  id: idx + 1,
  number: ch.number,
  title: ch.title,
  content: ch.content,
  parentId: ch.parentId,
  order: ch.order,
}));

fs.writeFileSync(
  path.join(OUTPUT_DIR, 'chapters.json'),
  JSON.stringify(chaptersJson, null, 2),
  'utf-8'
);
console.log(`Wrote chapters.json with ${chaptersJson.length} chapters`);
