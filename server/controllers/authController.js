import bcrypt from 'bcryptjs'
import { z } from 'zod'
import User from '../models/User.js'
import { generateToken } from '../utils/generateToken.js'

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.email(),
  password: z.string().min(6),
})

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

const userResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
})

export const register = async (req, res) => {
  const parsed = registerSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message })
  }
  const { name, email, password } = parsed.data

  const exists = await User.findOne({ email })
  if (exists) return res.status(409).json({ message: 'Email already registered' })

  const hashed = await bcrypt.hash(password, 10)
  const user = await User.create({ name, email, password: hashed })

  res.status(201).json({ user: userResponse(user), token: generateToken(user._id) })
}

export const login = async (req, res) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message })
  }
  const { email, password } = parsed.data

  const user = await User.findOne({ email }).select('+password')
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  res.json({ user: userResponse(user), token: generateToken(user._id) })
}

export const getMe = async (req, res) => {
  res.json({ user: userResponse(req.user) })
}