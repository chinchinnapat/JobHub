import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import {prisma} from "../../../lib/prisma"

const getJwtSecret = () =>{
    const secret = process.env.JWT_SECRET
    if(!secret) throw new Error("JWT_SECRET is not defined")
        return new TextEncoder().encode(secret)
}

export async function GET(){
    try{
        const posts = await prisma.post.findMany({
            orderBy: {createdAt: 'desc'},
            select: {
                id: true,
                title: true,
                content: true,
                createdAt: true,
                author:  {
                    select: {name: true, email: true}
                }
            }
        })
        return NextResponse.json(posts, {status: 200})
    }catch(err){
        console.error("Get posts error: ", err)
        return NextResponse.json({error: 'internal error'}, {status: 500})
    }
}

export async function POST(req: Request){
    const cookieStore = await cookies()
    const tokenCookie = cookieStore.get("token")

    if(!tokenCookie){
        return NextResponse.json({error: "unauthorized - missing token"}, {status: 401})
    }

    let payload: any
    try{
        const verified = await jwtVerify(tokenCookie.value, getJwtSecret())
        payload = verified.payload
    }catch{
        return NextResponse.json({error: 'unauthorized - invalid token'}, {status: 401})
    }

    let body: unknown
    try{
        body = await req.json()
    }catch{
        return NextResponse.json({error: "invalid JSON"}, {status: 400})
    }

    const {title, content} = (body ?? {}) as Record<string, unknown>

    if(typeof title !== 'string' || typeof content !== 'string'){
        return NextResponse.json({error: "title and content are required"}, {status: 400})
    }

    const cleanTitle = title.trim()
    const cleanContent = content.trim()

    if(cleanTitle.length < 1 || cleanTitle.length > 200){
        return NextResponse.json({error: "title must be 1-200 characters"}, {status: 400})
    }

    if(cleanContent.length < 1 || cleanContent.length > 5000){
        return NextResponse.json({error: "content must be 1-5000 characters"}, {status: 400})
    }

    try{
        const post = await prisma.post.create({
            data: {
                title: cleanTitle,
                content: cleanContent,
                authorId: payload.userId
            },
            select: {
                id: true,
                title: true,
                content: true,
                createdAt: true,
                authorId: true
            }
        })

        return NextResponse.json(post, {status: 201})
    }catch(err){
        console.error("Create post error: ", err)
        return NextResponse.json({error: 'internal error'}, {status: 500})
    }
}