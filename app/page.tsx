"use client"

import { useEffect, useState } from "react"
import axios from "axios"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Chat from "./Chat"

interface User {
  id: number
  username?: string | null
  phone?: string | null
  image?: string | null
}

export default function UsersList() {
  const [users, setUsers] = useState<User[]>([])
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  // Replace with your logged-in user info
  const currentUserId = 148
  const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MTQ4LCJlbWFpbCI6InJld2FuYWRlbDEyNjZAZ21haWwuY29tIiwidHlwZSI6ImFkbWluIiwiaWF0IjoxNzYzMTUxMjcyLCJleHAiOjE3NjU3NDMyNzJ9.g8B91KjqnYY2UUQwMCfGSj4-7fWmYcQvYKCozVc1UdI"

  // Fetch users from API
  const fetchUsers = async () => {
    try {
      const res = await axios.get(
        "http://localhost:5000/api/dashboard/users?page=1&limit=20&type=user",
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setUsers(res.data.data.result)
    } catch (err) {
      console.error("Failed to fetch users:", err)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const startChat = (user: User) => {
    setSelectedUser(user)
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-bold">Users</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {users.map((user) => (
          <Card key={user.id} className="flex justify-between items-center p-4">
            <div className="flex items-center gap-3">
              {user.image && <img src={user.image} alt="" className="w-10 h-10 rounded-full" />}
              <div>
                <p className="font-medium">{user.username || `User ${user.id}`}</p>
                <p className="text-sm text-muted-foreground">{user.phone || "-"}</p>
              </div>
            </div>
            <Button
              onClick={() => startChat(user)}
              className="bg-primary text-primary-foreground"
            >
              Chat
            </Button>
          </Card>
        ))}
      </div>

      {selectedUser && (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">
            Chat with {selectedUser.username || `User ${selectedUser.id}`}
          </h2>

          <Chat
            receiverId={selectedUser.id}
            currentUserId={currentUserId}
            token={token}
          />
        </div>
      )}
    </div>
  )
}
