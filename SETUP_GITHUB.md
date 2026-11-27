# Putting Quantum Eraser WebTool on GitHub

When this is set up you'll have:

- **A website** anyone can open, with nothing to install: `https://YOUR-USERNAME.github.io/quantum-eraser/`
- **Download links** for the Windows and Mac desktop apps, built automatically by GitHub: `https://github.com/YOUR-USERNAME/quantum-eraser/releases/latest`

You never need to build anything on your own computer. GitHub does it every time you upload changes.

---

## 1. Create the repository (2 minutes)

1. Sign in at **github.com** (or create a free account).
2. Click **+** (top right) → **New repository**.
3. Repository name: `quantum-eraser`
4. Choose **Public**. Free GitHub Pages websites need a public repository.
5. Leave "Add a README" **unticked**, then click **Create repository**.

## 2. Turn on the website (30 seconds)

1. In the new repository, click **Settings** (top bar) → **Pages** (left menu).
2. Under **Build and deployment → Source**, choose **GitHub Actions**.

## 3. Upload the files

1. Click the **Code** tab. On the empty-repository page, click the link **"uploading an existing file"**.
2. Open the unzipped `QuantumEraser` folder on your computer, select **everything inside it** (Ctrl+A on Windows, Cmd+A on Mac), and drag it onto the GitHub page.
   - Drag the folder's *contents*, not the folder itself, so `app.py` ends up at the top level.
   - Leave out the `.venv`, `build` and `dist` folders if you've run the app. They're large and not needed. The included `.gitignore` file lists them.
3. Make sure a **`.github`** folder appears in the list of uploaded files. (On a Mac, Finder hides it: press **Cmd+Shift+.** to show hidden files first.)
4. Click **Commit changes**.

## 4. Wait for GitHub to build everything

Click the **Actions** tab. Two jobs start automatically:

| Job | Takes | Makes |
|-----|-------|-------|
| **Publish website** | ~1 min | the website |
| **Build desktop apps** | ~5–10 min | the Windows + Mac downloads |

A green tick ✅ means done. Your website address is shown under **Settings → Pages**.

**Tip:** on the repository's main page, click the ⚙ gear next to **About** and tick **"Use your GitHub Pages website"**. The site link then shows at the top of the repo.

## 5. Share it

Send people the website link. It works on any computer, tablet or phone, and the home page has the **Download** buttons for anyone who wants the offline app. Links don't get blocked by email filters the way attachments do.

---

## Updating later

Edit a file on GitHub (click it → ✏ pencil icon), or upload a new version with **Add file → Upload files**. The website and the downloads rebuild automatically.

## If something goes wrong

- **"Publish website" fails with a Pages error:** step 2 wasn't done. Do it, then in **Actions** open the failed run and click **Re-run all jobs**.
- **"Build desktop apps" fails at "Publish release" with a permission error:** go to **Settings → Actions → General → Workflow permissions**, choose **Read and write permissions**, save, and re-run.
- **No jobs appear in Actions:** the `.github` folder didn't upload. Use **Add file → Upload files** and drag in just the `.github` folder (see step 3.3).
- **Download buttons give a 404:** the "Build desktop apps" job hasn't finished yet, or failed. Check the Actions tab.
