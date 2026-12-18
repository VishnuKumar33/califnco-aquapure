/**
 * Standalone zero-cost daily AI product poster (Node 18+ built-in fetch).
 * Mirrors the n8n workflow: Picks 1 product -> Gemini caption+hashtags ->
 * HuggingFace image gen -> ImgBB public host -> Instagram Graph API + optional WAHA WhatsApp Status.
 */
import fs from 'node:fs';

const {
  GEMINI_API_KEY,
  HF_API_TOKEN,
  IMGBB_API_KEY,
  IG_USER_ID,
  META_ACCESS_TOKEN,
  WAHA_BASE_URL,
} = process.env;

const stateFile = 'automation/posted-state.json';
const csv = fs.readFileSync('automation/products-sheet-template.csv', 'utf8').trim().split('\n').slice(1);
const posted = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : [];

const row = csv.map((line) => {
  const [sku, name, category, price, specs] = line.split(',');
  return { sku, name, category, price, specs };
}).find((p) => !posted.includes(p.sku));

if (!row) {
  console.log('All template products have already been posted.');
  process.exit(0);
}

console.log('Selected product:', row.name);

// 1. Generate Caption + Hashtags via Gemini
const gemRes = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`,
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{
        parts: [{
          text: `Write a crisp Instagram caption (max 90 words) with 12 hashtags for ${row.name} (${row.category}) priced at ₹${row.price}. Brand: Califnco AquaPure.`,
        }],
      }],
    }),
  }
);
const gemData = await gemRes.json();
const caption = gemData?.candidates?.[0]?.content?.parts?.[0]?.text || `${row.name} — Pure water by Califnco AquaPure! #WaterPurifier #Califnco`;

// 2. Generate Product Image via Hugging Face Inference API
const hfRes = await fetch(
  'https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell',
  {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${HF_API_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      inputs: `Studio commercial product photography of ${row.name}, sleek modern water purifier on clean marble kitchen counter, bright natural light, photorealistic`,
    }),
  }
);
const imgBuf = Buffer.from(await hfRes.arrayBuffer());

// 3. Upload to ImgBB for public HTTPS URL
const form = new FormData();
form.append('image', new Blob([imgBuf], { type: 'image/png' }), `${row.sku}.png`);
const imgbbRes = await fetch(`https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`, {
  method: 'POST',
  body: form,
});
const imgbbData = await imgbbRes.json();
const publicImageUrl = imgbbData?.data?.url;
console.log('Hosted Image URL:', publicImageUrl);

// 4. Publish to Instagram via Meta Graph API
if (IG_USER_ID && META_ACCESS_TOKEN && publicImageUrl) {
  const createRes = await fetch(
    `https://graph.facebook.com/v20.0/${IG_USER_ID}/media?image_url=${encodeURIComponent(publicImageUrl)}&caption=${encodeURIComponent(caption)}&access_token=${META_ACCESS_TOKEN}`,
    { method: 'POST' }
  );
  const { id: creationId } = await createRes.json();
  if (creationId) {
    await fetch(
      `https://graph.facebook.com/v20.0/${IG_USER_ID}/media_publish?creation_id=${creationId}&access_token=${META_ACCESS_TOKEN}`,
      { method: 'POST' }
    );
    console.log('Published to Instagram:', creationId);
  }
}

// 5. Bonus: Post to WhatsApp Status via WAHA
if (WAHA_BASE_URL && publicImageUrl) {
  await fetch(`${WAHA_BASE_URL}/api/default/status/image`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      file: { mimetype: 'image/png', url: publicImageUrl },
      caption,
    }),
  });
  console.log('Posted to WhatsApp Status via WAHA');
}

posted.push(row.sku);
fs.writeFileSync(stateFile, JSON.stringify(posted, null, 2));
