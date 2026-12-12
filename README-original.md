# Velmora Suites — Website Starter

A responsive, static hotel website for **Velmora Suites, Lagos, Nigeria**.

## Included
- `index.html` — page structure and content
- `styles.css` — responsive luxury visual identity
- `app.js` — availability, enquiry and chat interface with n8n webhook integration

## 1. Configure the n8n webhook
1. Open your n8n workflow and open the **Hotel Webhook** node.
2. Confirm its HTTP method is **POST** and its path is the one configured in your workflow (the prepared workflow used `hotel-ai-operations`).
3. Save and activate the workflow.
4. Copy the **Production URL** from the Webhook node. Do not use the Test URL.
5. In `app.js`, replace:
   `PASTE_N8N_PRODUCTION_WEBHOOK_URL_HERE`
   with the Production URL, keeping the quotation marks.
6. Deploy the updated files.

The website sends JSON with `channel: "website"`, an `action`, `message`, and relevant guest/date fields. Your n8n Normalize and Validate node must accept these fields. Confirm exact field names against your current workflow before taking live bookings.

## 2. Deploy on GitHub Pages
1. Create a GitHub repository, e.g. `velmora-suites`.
2. Upload `index.html`, `styles.css`, and `app.js` to the repository root.
3. Open **Settings → Pages**.
4. Under Build and deployment, select **Deploy from a branch**, choose `main` and `/ (root)`, then Save.
5. Wait for GitHub Pages to publish the site.

You can also upload this folder to another static hosting provider.

## 3. Important before launch
This is a frontend starter, not a completed hotel booking backend. The actual n8n workflow must be tested end-to-end. In particular:
- Confirm the webhook's accepted payload fields and its response format.
- Confirm room inventory, rates, occupancy, policies and contact details.
- Replace illustrative room categories/photos with actual hotel inventory and licensed photographs.
- Add a real hotel telephone number, email and WhatsApp contact after they are supplied.
- Add privacy policy and terms that reflect the hotel's real practices.
- Configure spam protection, rate limiting and request validation at the webhook/reverse-proxy layer. The public webhook URL is visible in browser code; never put credentials, API keys or payment secrets in `app.js`.
- Do not collect card details in this static website. Use a compliant payment provider if online payment is later required.
- Do not confirm a booking or payment based only on a browser response. The backend must validate availability and payment status.

## 4. Current placeholders
- Room names are suggested categories, not verified inventory.
- Room prices are intentionally not displayed.
- Images are remote Unsplash image URLs and require internet access.
- Contact details and hotel policies are not yet supplied.
- The chatbot and forms remain disconnected until the Production Webhook URL is configured.
