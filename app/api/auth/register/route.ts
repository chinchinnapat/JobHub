import { NextResponse } from "next/server";
import bcrypt from 'bcryptjs'
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: Request){
    let body: unknown
    try{
        body = await req.json()
    }catch{
        return NextResponse.json({error: "invalid JSON"}, {status: 400})
    }

    const {email, name, password} = (body ?? {}) as Record<string, unknown>

    if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string'){
        return NextResponse.json({error: 'email, password and name are required'}, {status: 400})
    }

    const cleanEmail = email.trim().toLocaleLowerCase()
    const cleanName = name.trim()

    if(!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254){
        return NextResponse.json({error: "invalid email"}, {status: 400})
    }

    if (password.length < 8 || new TextEncoder().encode(password).length > 72){
        return NextResponse.json({error: "password must be 8-72 bytes"}, {status: 400})
    }

    if(cleanName.length < 1 || cleanName.length > 50){
        return NextResponse.json({error: "name must be 1-50 characters"}, {status: 400})
    }

    const existing = await prisma.user.findUnique({
        where: {email: cleanEmail},
        select: {id: true}
    })
    if(existing){
        return NextResponse.json({error: "email already registered"}, {status: 409})
    }

    const passwordHash = await bcrypt.hash(password, 12)

    try{
        const user = await prisma.user.create({
            data: {email: cleanEmail, name: cleanName, passwordHash},
            select: {email: true, name: true, role: true}
        })

        return NextResponse.json(user, {status: 201})
    }catch(err){
        if(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002'){
            return NextResponse.json({error: 'email already registered'}, {status: 409})
        }
        console.error(err)
        return NextResponse.json({error: "internal error"}, {status: 500})
    }
}