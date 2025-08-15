# SourceVault - Secure File Storage

A privacy-focused file storage application with client-side encryption, powered by Web3.Storage and IPFS.

## Features

- 🔐 **Client-side AES-256 encryption** - Files are encrypted before leaving your browser
- 🌐 **Decentralized storage** - Files stored on IPFS via Web3.Storage
- 📊 **5GB storage limit per user** - Fair usage for all users
- 🎨 **Beautiful UI** - Built with shadcn/ui and Tailwind CSS
- 🌓 **Dark/Light mode** - Toggle between themes
- 📁 **File management** - Upload, download, delete, and share files
- 🔗 **File sharing** - Generate shareable links for your files
- 💾 **Token pool system** - Support for up to 100TB of total storage

## Tech Stack

- **Frontend**: Next.js 15, React 19, TypeScript
- **UI**: shadcn/ui, Tailwind CSS
- **Database**: PostgreSQL with Prisma ORM
- **Storage**: Web3.Storage (IPFS)
- **Encryption**: AES-256-GCM with CryptoJS
- **Package Manager**: Bun

## Getting Started

### Prerequisites

- Node.js 18+ or Bun
- PostgreSQL database
- Web3.Storage API tokens

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/sourcevault.git
cd sourcevault
```

2. Install dependencies:
```bash
bun install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` with your configuration:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/sourcevault"
WEB3_STORAGE_TOKENS='["token1","token2","token3"]'
```

4. Run database migrations:
```bash
bunx prisma migrate deploy
bunx prisma generate
```

5. Start the development server:
```bash
bun dev
```

Visit `http://localhost:3000` to see the application.

## Web3.Storage Token Pool

The application supports multiple Web3.Storage tokens for increased storage capacity:

- Each token provides 1TB of free storage
- Add up to 100 tokens for 100TB total capacity
- Tokens are automatically load-balanced
- Failed tokens automatically failover to the next available

### Getting Web3.Storage Tokens

1. Visit [web3.storage](https://web3.storage)
2. Create an account
3. Generate API tokens
4. Add tokens to your `.env` file as a JSON array

## Project Structure

```
/app
  /file-upload      - Main file storage interface
  /api
    /files          - File upload/download APIs
    /storage        - Storage statistics API
/components
  /ui               - shadcn/ui components
  Sidebar.tsx       - Collapsible navigation sidebar
  ThemeToggle.tsx   - Dark/light mode toggle
  FileUploadUser.tsx - File upload component
  FileListUser.tsx  - File list/grid component
/lib
  /crypto           - Encryption utilities
  /storage          - Token pool management
/prisma
  schema.prisma     - Database schema
```

## Features in Detail

### File Encryption
- Files are encrypted client-side using AES-256-GCM
- Each file has a unique encryption key
- Keys are stored encrypted in the database
- Files never leave the browser unencrypted

### Storage Management
- 5GB limit per user (configurable)
- Real-time storage usage tracking
- Visual progress bar showing usage
- Automatic prevention of uploads when limit reached

### File Sharing
- Generate unique shareable links
- Copy link with one click
- Optional public/private file settings

### UI Features
- Responsive design for all devices
- Grid and list view options
- Search and filter capabilities
- Drag-and-drop file upload
- Progress indicators for uploads

## Security

- All files are encrypted before upload
- Encryption keys never sent in plaintext
- IPFS provides content-addressed storage
- No single point of failure
- Optional password protection (coming soon)

## Deployment

### Production Build

```bash
bun run build
bun run start
```

### Database Setup

Ensure your production database is configured and migrations are applied:

```bash
bunx prisma migrate deploy
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is open source and available under the MIT License.

## Acknowledgments

- [Web3.Storage](https://web3.storage) for decentralized storage
- [shadcn/ui](https://ui.shadcn.com) for beautiful UI components
- [IPFS](https://ipfs.io) for the distributed web