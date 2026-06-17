# 公開手順

このアプリは静的HTML/CSS/JavaScriptだけで動くため、GitHub Pages、Cloudflare Pages、Netlify、さくらのレンタルサーバ等にそのまま公開できます。

## 公開対象ファイル

公開に必要なのは以下だけです。

- `index.html`
- `styles.css`
- `app.js`
- `data/questions.js`
- `pdfs/`
- `README.md`
- `NOTICE.md`

`tools/`、`data/extracted_text/`、`data/questions.json`、`data/build-report.json` は再生成・確認用なので、公開しなくても動作します。

## GitHub Pagesで公開する場合

1. GitHubで新しいリポジトリを作成します。
2. 上記の公開対象ファイルをアップロードします。
3. GitHubの `Settings` → `Pages` を開きます。
4. `Build and deployment` の `Source` を `Deploy from a branch` にします。
5. `Branch` を `main`、フォルダを `/root` にして保存します。
6. 数分後に表示されるURLへアクセスします。

## Netlifyで公開する場合

1. Netlifyで `Add new site` → `Deploy manually` を選びます。
2. 公開対象ファイルを入れたフォルダをドラッグ&ドロップします。
3. 発行されたURLで公開されます。

## 公開前チェック

- 初期表示で正解欄が表示されないこと
- 選択肢を押した後に正解が表示されること
- 画面下部の出典・加工表記が残っていること
- 国土交通省公式アプリと誤認される表現がないこと
