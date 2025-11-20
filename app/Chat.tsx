"use client"

import { useEffect, useState, useRef } from "react"
import { io, type Socket } from "socket.io-client"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Send, Check, CheckCheck } from "lucide-react"

interface Message {
  id: number
  sender: { id: number; username?: string | null }
  content: string
  isRead: boolean
  createdAt: string
}

interface Props {
  receiverId: number
  currentUserId: number
  token: string
}

export default function Chat({ receiverId, currentUserId, token }: Props) {
  const socketRef = useRef<Socket | null>(null)
  const [conversationId, setConversationId] = useState<number | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [messageInput, setMessageInput] = useState("")
  const [typingUsers, setTypingUsers] = useState<Set<number>>(new Set())
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => scrollToBottom(), [messages])

  useEffect(() => {
    const socket = io("http://localhost:5000/", { auth: { token } })

    socket.on("connect", () => {
      console.log("Connected:", socket.id)

      // Join or create conversation
      socket.emit(
        "joinConversation",
        { userId: currentUserId, receiverId },
        (res: { conversationId: number }) => {
          setConversationId(res.conversationId)
        }
      )
    })

    // Receive all existing messages
    socket.on("conversationMessages", (data: Message[]) => setMessages(data))

    // Receive new messages in real-time
    socket.on("sendMessage", (msg: Message) =>
      setMessages((prev) => [...prev, msg])
    )

    // Typing indicator
    socket.on("typing", (id: number) =>
      setTypingUsers((prev) => new Set([...prev, id]))
    )

    // Remove typing indicator after user stops typing
    socket.on("stopTyping", (id: number) =>
      setTypingUsers((prev) => {
        const newSet = new Set(prev)
        newSet.delete(id)
        return newSet
      })
    )

    // Read receipts
    socket.on("readMessage", ({ messageId }: { messageId: number }) => {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === messageId ? { ...msg, isRead: true } : msg
        )
      )
    })

    socketRef.current = socket
    return () => socket.disconnect()
  }, [receiverId, currentUserId, token])

  const handleSendMessage = () => {
    if (!messageInput.trim() || !socketRef.current || !conversationId) return

    socketRef.current.emit("sendMessage", {
      conversationId,
      senderId: currentUserId,
      content: messageInput,
      type: "TEXT",
    })

    setMessageInput("")
    socketRef.current.emit("stopTyping", { conversationId, userId: currentUserId })
  }

  const handleTyping = () => {
    if (!socketRef.current || !conversationId) return
    socketRef.current.emit("typing", { conversationId, userId: currentUserId })
  }

  const handleMarkAsRead = (messageId: number) => {
    if (!socketRef.current || !conversationId) return
    socketRef.current.emit("readMessage", { messageId, conversationId })
  }

  return (
    <Card className="p-4 space-y-4 bg-muted">
      <div className="h-96 overflow-y-auto space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-2 rounded-lg ${
              msg.sender.id === currentUserId
                ? "bg-primary text-primary-foreground ml-auto max-w-xs"
                : "bg-card max-w-xs"
            }`}
          >
            <div className="text-xs opacity-70 mb-1">
              {msg.sender.username || `User ${msg.sender.id}`}
            </div>
            <p>{msg.content}</p>
            <div className="flex items-center justify-between text-xs mt-1 gap-2">
              <span className="opacity-70">
                {new Date(msg.createdAt).toLocaleTimeString()}
              </span>
              <div onClick={() => handleMarkAsRead(msg.id)}>
                {msg.isRead ? (
                  <CheckCheck className="w-4 h-4" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
              </div>
            </div>
          </div>
        ))}
        {typingUsers.size > 0 && (
          <div className="p-2 italic text-sm text-muted-foreground">
            {Array.from(typingUsers).join(", ")}{" "}
            {typingUsers.size === 1 ? "is" : "are"} typing...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex gap-2">
        <Input
          value={messageInput}
          onChange={(e) => {
            setMessageInput(e.target.value)
            handleTyping()
          }}
          onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
          placeholder="Type a message..."
          className="flex-1"
        />
        <Button
          onClick={handleSendMessage}
          className="bg-primary text-primary-foreground"
        >
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  )
}
