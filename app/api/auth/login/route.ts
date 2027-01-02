import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";
import {prisma} from '../../../../lib/prisma'
import { Role } from "@/app/generated/prisma/enums";

const getJwtSecret = () =>{
    const secret = process.env.JWT_SECRET
    if(!secret){
        throw new Error("JWT_SECRET is not defined in environment variables")
    }
    return new TextEncoder().encode(secret)
}


const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(req: Request){
    let body: unknown
    try{
        body = await req.json()
    }catch{
        return NextResponse.json({error: "invalid JSON"}, {status: 400})
    }

    const {email, password} = (body ?? {}) as Record<string, unknown>

    if(typeof email !== 'string' || typeof password !== 'string'){
        return NextResponse.json({error: "invalid email or password"}, {status: 401})
    }

    const cleanEmail = email.trim().toLocaleLowerCase()

    if (!EMAIL_RE.test(cleanEmail)){
        return NextResponse.json({error: "invalid email or password"}, {status: 401})
    }

    try{
        const user = await prisma.user.findUnique({
            where: {email: cleanEmail}
        })

        const genericAuthError = {error: 'invalid email or password'}

        if(!user){
            await bcrypt.compare(password, '$2b$12$invalidhashdummydummy1234567890abcdefghijklmnopqrs')
            return NextResponse.json(genericAuthError, {status: 401})
        }

        const passwordMatch = await bcrypt.compare(password, user.passwordHash)
        if(!passwordMatch){
            return NextResponse.json(genericAuthError, {status: 401})
        }

        const token = await new SignJWT({
            userId: user.id,
            email: user.email,
            role: user.role,
            tokenVersion: user.tokenVersion
        })

            .setProtectedHeader({alg: 'HS256'})
            .setIssuedAt()
            .setExpirationTime('1d')
            .sign(getJwtSecret())

            const response = NextResponse.json({
                message: "login successful",
                user: {email: user.email, name: user.name, role: user.role}
            }, {status: 200}
        )

        response.cookies.set({
            name: 'token',
            value: token,
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24
        })

        return response
    }catch(error){
        console.error("Login error: ", error)
        return NextResponse.json({error: 'internal error'}, {status: 500})
    }
}