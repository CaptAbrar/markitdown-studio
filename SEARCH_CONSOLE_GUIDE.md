# Google Search Console Setup Guide for MarkItDown

This guide will walk you through verifying your web app (`markitdown.neosparkx.com`) with Google Search Console (GSC) and submitting your newly generated sitemap.

## 1. Preparation
Your app is already fully prepared! We have generated two key files in your `public/` folder:
- **`sitemap.xml`**: Maps out the public pages (`/`, `/docs`, `/privacy`, `/terms`) so Google knows exactly what to index.
- **`robots.txt`**: Guides Google's crawlers, explicitly telling them to index your public pages while blocking private routes (`/login`, `/profile`, `/history`) to keep your search results clean.

*Note: Since you are using Vite, any files placed in the `public/` directory will automatically be served at the root of your domain when deployed.*

---

## 2. Add Property to Google Search Console

1. Go to [Google Search Console](https://search.google.com/search-console).
2. Click **Add property** (or "Start now" if you don't have an account).
3. You will see two options: **Domain** and **URL prefix**.
4. Choose **URL prefix** and enter `https://markitdown.neosparkx.com`.
   - *Why URL Prefix?* Since you are using a subdomain (`markitdown.neosparkx.com`), URL prefix is usually faster and easier to verify than setting up root domain DNS records.
5. Click **Continue**.

---

## 3. Verify Ownership

Google needs to know you own this website. You have three common options. **Option A (HTML Tag) is recommended for web apps.**

### Option A: HTML Tag (Recommended)
This is the easiest method for single-page applications.
1. In the verification window, scroll down and expand the **HTML tag** section.
2. Copy the meta tag provided (it looks like `<meta name="google-site-verification" content="YOUR_CODE" />`).
3. Open your project's `index.html` file (located in the root directory).
4. Paste the meta tag inside the `<head>` section, right below your `<title>`.
5. Deploy your site to Cloudflare Pages.
6. Once deployed, go back to GSC and click **Verify**.

### Option B: HTML File Upload
1. In the verification window, download the HTML verification file (e.g., `google12345.html`).
2. Move this file into your `public/` folder (the same place as `sitemap.xml`).
3. Deploy your site.
4. Go back to GSC and click **Verify**.

### Option C: DNS Record (Cloudflare)
If you manage `neosparkx.com` DNS via Cloudflare:
1. Choose the **Domain Name Provider** verification option.
2. Copy the TXT record.
3. Go to your Cloudflare dashboard > DNS.
4. Add a new `TXT` record. Set Name to `markitdown` and Content to the copied code.
5. Wait a few minutes for DNS to propagate, then click **Verify** in GSC.

---

## 4. Submit Your Sitemap

Once you are verified and inside the Search Console dashboard:

1. Look at the left-hand sidebar and click **Sitemaps** (under the "Indexing" section).
2. Under "Add a new sitemap", you will see your URL prefix (`https://markitdown.neosparkx.com/`).
3. In the text box next to it, type `sitemap.xml`.
4. Click **Submit**.

You will see a success message. It may say "Pending" initially; Google will crawl your site over the next few hours/days.

---

## 5. What to Expect Next
- **Indexing Takes Time:** Google might take a few days to index your pages. You can track progress in the **Pages** report under "Indexing".
- **Core Web Vitals:** Keep an eye on the "Experience" tab in GSC. Since your app is built with React/Vite, ensure your initial load time (LCP) remains fast to maintain good SEO rankings.
- **Updates:** Whenever you add a new public route, just update `public/sitemap.xml` and Google will automatically pick it up during its next crawl!
