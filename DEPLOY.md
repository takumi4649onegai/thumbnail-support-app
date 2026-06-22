# デプロイ手順

## ローカル確認

```bash
npm install
npm.cmd run build
```

ビルドが成功すると `dist` フォルダが生成されます。

## まずはVercel公開をおすすめします

- build command: `npm run build`
- output directory: `dist`

このアプリは Vite + React の静的サイトとして公開できます。
ChatGPTとの連携は手動コピペ前提なので、OpenAI APIキーやサーバー処理は不要です。

VercelはGitHubリポジトリと連携すると、GitHubへpushするだけで自動デプロイされます。
まずはGitHub PagesよりVercel前提で進めるのがおすすめです。

## 初回だけ必要な作業

1. GitHubで新しいリポジトリを作成
2. このローカルフォルダをGit管理
3. GitHubリモートを設定
4. `git push`
5. VercelでGitHubリポジトリをImport
6. Build Command: `npm run build`
7. Output Directory: `dist`
8. Deploy

例：

```bash
git init
git add .
git commit -m "initial commit"
git branch -M main
git remote add origin https://github.com/USER/REPO.git
git push -u origin main
```

GitHubリポジトリ作成、ログイン、Vercel連携は手動で行ってください。
このアプリ内やbatファイルには、GitHubトークンや秘密情報を保存しないでください。

## 毎回の更新

1. Codexで修正
2. ローカルで動作確認
3. `deploy-app.bat` を実行
4. build成功後、GitHubへpush
5. Vercelが自動で再デプロイ
6. 公開URLを確認

`deploy-app.bat` は、buildに失敗した場合はpushせずに停止します。
GitHubリモート `origin` が未設定の場合も、案内を出して停止します。

## GitHub Pages に公開する場合

GitHub Pagesでも公開できますが、リポジトリ配下のサブパスで公開する場合は、Viteの `base` 設定が必要になることがあります。
今回はVercel前提の運用を優先してください。

## データ保存の注意

このアプリは LocalStorage 保存です。
別PC・スマホ・別ブラウザでは保存データが自動同期されません。

別端末で作業する場合は、アプリ上部の「データバックアップ」からJSONをエクスポートし、移動先のブラウザでインポートしてください。

公開URLでアプリを開いても、案件データはブラウザごとのLocalStorageに保存されます。
自宅PC・スマホ・外出先PCでデータは自動同期されません。
必要に応じて「全データをエクスポート」「データをインポート」を使って移動してください。

## 機密情報の注意

クラウド公開したURLは、アクセスできる人ならアプリを開けます。
案件文、クライアント情報、参考URLなどを扱う場合は、公開範囲や共有URLの扱いに注意してください。

## PWAについて

今回はPWA対応は見送っています。
まずはブラウザのブックマーク、またはスマホの「ホーム画面に追加」を使って運用してください。
