# WhatsApp Multi-Session Bulk Sender

A professional, multi-session WhatsApp marketing tool with a modern dark UI.

## 🚀 Features

-   **Multi-Session Support**: Manage multiple WhatsApp accounts simultaneously.
-   **Modern Dashboard**: clean, dark-themed UI with Phosphor icons.
-   **Bulk Sending**: Send texts and media (images/videos/docs) to thousands of numbers.
-   **Smart Delays**: Configurable delays (1s, 3s, 5s, 10s) to avoid bans.
-   **Real-time Logs**: Watch the sending progress and status.

## 🛠️ Installation & Run

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Start the Server**:
    ```bash
    npm start
    ```
    *(Or `node index.js`)*

3.  **Open in Browser**:
    Go to [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

-   `src/public/`: Frontend (HTML, CSS, JS)
-   `src/services/`: Backend logic (WhatsApp Client)
-   `src/controllers/`: API Endpoints
-   `.wwebjs_auth/`: Session storage (Do not delete if you want to keep sessions)
-   `uploads/`: Temporary file storage

## 💡 Usage

1.  Click **+ New Session** in the sidebar.
2.  Scan the QR code with your WhatsApp (Linked Devices).
3.  Once connected (Green icon), select the session.
4.  Enter numbers, message, and select delay.
5.  Click **Start Campaign**.
