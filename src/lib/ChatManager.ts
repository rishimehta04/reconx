import Gun from 'gun/gun';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';

// Chat message object structure
export interface ChatMessage {
  text: string;
  objectID: string;
  type: string;
  senderID: string;
  timestamp: number;
}

class SimpleEventEmitter {
  private listeners: { [event: string]: Function[] } = {};

  on(event: string, callback: Function) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  off(event: string, callback: Function) {
    if (this.listeners[event]) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    }
  }

  emit(event: string, ...args: any[]) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => callback(...args));
    }
  }
}

class ChatManager {
    private gun: typeof Gun;
    private roomId: string;
    private localUserId: string;
    private chatHistoryFile: string;
    private fileContentHash: string | null = null;
    private eventEmitter: SimpleEventEmitter;
    private uniqueMessageIds: Set<string> = new Set();

    constructor(publicKeyA: string, publicKeyB: string, localUserId: string) {
        this.roomId = this.getRoomId(publicKeyA, publicKeyB);
        this.localUserId = localUserId;
        this.chatHistoryFile = `${this.roomId}.json`;
        this.eventEmitter = new SimpleEventEmitter();

        this.gun = Gun({
            peers: [
                'https://gun-manhattan.herokuapp.com/gun',
                'https://gun-boston.herokuapp.com/gun',
                'https://gun-seattle.herokuapp.com/gun',
                'https://gun-syd.herokuapp.com/gun',
                'https://gun-chicago.herokuapp.com/gun',
                'https://gun-nyc.herokuapp.com/gun',
            ]
        });

        this.listenToGun();
        this.pollChatHistoryChanges();
    }

    // Sort public keys to form room ID
    private getRoomId(keyA: string, keyB: string): string {
        return [keyA, keyB].sort().join('-');
    }

    // Listen to Gun.js layer for new messages
    private listenToGun() {
        const gunRoom = this.gun.get(this.roomId);

        gunRoom.map().on(async (data: ChatMessage | null, key: string) => {
            if (data && data.type === 'message') {
                const isUnique = await this.isUniqueMessage(data);
                if (isUnique) {
                    await this.appendMessageToHistory(data);
                    this.eventEmitter.emit('messageSaved', data);
                }
            }
        });
    }

    // Check if the message is unique
    private async isUniqueMessage(message: ChatMessage): Promise<boolean> {
        if (this.uniqueMessageIds.has(message.objectID)) {
            return false;
        }
        const history = await this.readChatHistory();
        const isUnique = !history.some((msg: ChatMessage) => msg.objectID === message.objectID);
        if (isUnique) {
            this.uniqueMessageIds.add(message.objectID);
        }
        return isUnique;
    }

    // Poll the chat history file for changes
    private async pollChatHistoryChanges() {
        const checkInterval = 2000; // Poll every 2 seconds
        setInterval(async () => {
            try {
                const fileHash = await this.getChatHistoryHash();
                if (fileHash && fileHash !== this.fileContentHash) {
                    this.fileContentHash = fileHash;
                    this.eventEmitter.emit('messagesUpdated');
                }
            } catch (error) {
                console.error('Error polling chat history changes:', error);
            }
        }, checkInterval);
    }

    // Get the hash of the chat history file (used to detect changes)
    private async getChatHistoryHash(): Promise<string | null> {
        try {
            const result = await Filesystem.readFile({
                path: this.chatHistoryFile,
                directory: Directory.Documents,
                encoding: Encoding.UTF8,
            });
            return this.hashString(result.data as string);
        } catch (error) {
            return null;
        }
    }

    // Simple hashing function
    private hashString(str: string): string {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = (hash << 5) - hash + char;
            hash |= 0;
        }
        return hash.toString();
    }

    // Append a message to the local chat history JSON
    private async appendMessageToHistory(message: ChatMessage) {
        const history = await this.readChatHistory();
        const existingIndex = history.findIndex(msg => msg.objectID === message.objectID);
        if (existingIndex === -1) {
            history.push(message);
            history.sort((a, b) => a.timestamp - b.timestamp);
            await this.writeChatHistory(history);
            
            this.eventEmitter.emit('messageSaved', message);
            this.eventEmitter.emit('messagesUpdated');
        }
    }

    // Read chat history from the JSON file
    public async readChatHistory(): Promise<ChatMessage[]> {
        try {
            const result = await Filesystem.readFile({
                path: this.chatHistoryFile,
                directory: Directory.Documents,
                encoding: Encoding.UTF8,
            });
            return JSON.parse(result.data as string);
        } catch (error) {
            return [];
        }
    }

    // Write chat history to the JSON file
    private async writeChatHistory(history: ChatMessage[]) {
        await Filesystem.writeFile({
            path: this.chatHistoryFile,
            directory: Directory.Documents,
            data: JSON.stringify(history, null, 2),
            encoding: Encoding.UTF8,
        });
    }

    // Fetch the latest object from the Gun.js layer
    public fetchLatestObjectFromGun(): Promise<ChatMessage | null> {
        return new Promise((resolve) => {
            const gunRoom = this.gun.get(this.roomId);
            let latestObject: ChatMessage | null = null;

            gunRoom.map().once((data: ChatMessage) => {
                if (!latestObject || data.timestamp > latestObject.timestamp) {
                    latestObject = data;
                }
                resolve(latestObject);
            });
        });
    }

    // Fetch the latest message from chat history
    public async fetchLatestMessageFromHistory(): Promise<ChatMessage | null> {
        const history = await this.readChatHistory();
        return history.length > 0 ? history[history.length - 1] : null;
    }

    // Fetch message by object ID
    public async fetchMessageById(objectID: string): Promise<ChatMessage | null> {
        const history = await this.readChatHistory();
        return history.find((msg) => msg.objectID === objectID) || null;
    }

    // Fetch object ID by message content
    public async fetchObjectIdByMessage(content: string): Promise<string | null> {
        const history = await this.readChatHistory();
        const message = history.find((msg) => msg.text === content);
        return message ? message.objectID : null;
    }

    // Fetch messages by date
    public async fetchMessagesByDate(date: string): Promise<ChatMessage[]> {
        const history = await this.readChatHistory();
        return history.filter((msg) =>
            new Date(msg.timestamp).toISOString().startsWith(date)
        );
    }

    // Trigger messages updated event
    triggerMessagesUpdated() {
        this.eventEmitter.emit('messagesUpdated');
    }

    // Subscribe to the messageSaved event
    public onMessageSaved(callback: (message: ChatMessage) => void) {
        this.eventEmitter.on('messageSaved', callback);
    }

    // Unsubscribe from the messageSaved event
    public offMessageSaved(callback: (message: ChatMessage) => void) {
        this.eventEmitter.off('messageSaved', callback);
    }

    // Subscribe to messages updated event
    public onMessagesUpdated(callback: () => void) {
        this.eventEmitter.on('messagesUpdated', callback);
    }

    // Unsubscribe from messages updated event
    public offMessagesUpdated(callback: () => void) {
        this.eventEmitter.off('messagesUpdated', callback);
    }

    // Send a new message
    public async sendMessage(message: ChatMessage): Promise<void> {
        try {
            await this.gun.get(this.roomId).get(message.objectID).put(message);
            await this.appendMessageToHistory(message);
        } catch (error) {
            console.error('Error sending message:', error);
            throw error;
        }
    }
}

export default ChatManager;
