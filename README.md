# 不動産鑑定士 短答過去問アプリ

国土交通省「不動産鑑定士試験 試験結果情報」に掲載されている短答式試験の直近5年分を使った静的Webアプリです。

- 対象: 令和8年、令和7年、令和6年、令和5年、令和4年
- 科目: 不動産に関する行政法規 / 不動産の鑑定評価に関する理論
- 問題数: 400問
- 出典: https://www.mlit.go.jp/totikensangyo/kanteishi/shiken02.html

## 開き方

`index.html` をブラウザで開きます。外部ライブラリは使っていないため、ファイルを直接開いて動作します。

解答は、選択肢を押したタイミングで表示されます。初期表示では正解欄と正解PDFリンクは表示されません。

## 一般公開

公開する場合は `public/` フォルダの中身をホスティングサービスへアップロードしてください。詳しくは `PUBLICATION.md` を参照してください。

## データ更新

PDFを差し替えた場合は、以下を実行すると `data/questions.js` と `data/questions.json` を再生成できます。

```bash
/Users/takehanahiroyuki/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3 tools/build_question_bank.py
```

PDF抽出テキストは `data/extracted_text/` に保存されます。
