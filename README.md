# 🤖 Cliibot

> [!NOTE]
> 紹介されている要素は最終リリース前に変更される可能性があります。

![Logo of Clii with text](.github/assets/image/logo-with-text.png)

[LiquidClii](https://github.com/Mf-3d/LiquidClii) の後継となるDiscordボットです。

## ✨ 主な機能

- 記念日を通知する機能

## 🚀 セットアップ

### 必要環境

- Node.js 22.0.0 以上
- npm
- PostgreSQL（Supabase）

### インストール

```bash
npm install
```

### 環境変数

`.env.example` を参考に `.env` を作成し、必要な値を設定してください。

### 起動

開発環境：

```bash
npm run dev
```

本番環境：

```bash
npm run build
npm start
```

### データベース

- 開発環境では PGlite を使用します。データはローカルに永続化されます。
- テスト環境では PGlite を使用します。
- 本番環境では Supabase（PostgreSQL）を使用します。

データベースへの接続時にマイグレーションが自動実行され、未適用のマイグレーションのみが適用されます。

## 📅 記念日の設定

記念日は `data/anniversaries` に配置されたYAMLファイルで管理します。

設定ファイルはYAML形式です。登録内容はJSON Schemaによって検証され、記念日IDの重複も許可されません。

```yaml
anniversaries:
  - id: "the-start-of-bot-development"
    name: "ボットの開発開始記念日"
    description: |
      今日はボット開発が始まった日です！
    date:
      month: 2
      day: 7
    guild-id: "YOUR_GUILD_ID"
    channel-id: "YOUR_CHANNEL_ID"
```

- `id`: 記念日を識別する一意のID
- `name`: 記念日の名前
- `description`: 通知に表示する説明（省略可能）
- `date`: 記念日の日付
- `guild-id`: 通知先のサーバーID
- `channel-id`: 通知先のチャンネルID

記念日は日本時間の午前7時に通知されます。

## ℹ️ 関連

- [**LiquidClii**](https://github.com/Mf-3d/LiquidClii) — Cliibotの前身。
  - LiquidClii
  - LiquidClii V2
  - LiquidClii #
