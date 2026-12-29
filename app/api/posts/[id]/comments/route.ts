import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import {prisma} from "../../../../../lib/prisma"
import { verify } from "crypto";

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET
    if(!secret) throw new Error("JWT_SECRET is not defined")
    return new TextEncoder().encode(secret)
}

export async function POST(req: Request, {params}: {params: Promise<{id: string}>}){
    const cookieStore = await cookies()
    const tokencookie = cookieStore.get("token")

    if(!tokencookie){
        return NextResponse.json({error: "unauthorized - missing token"}, {status: 401})
    }

    let payload: any
    try{
        const verified = await jwtVerify(tokencookie.value, getJwtSecret())
        payload = verified.payload
    }catch{
        return NextResponse.json({error: "unauthorized - invalid token"}, {status: 401})
    }

    const resolvedParams = await params
    const postId = parseInt(resolvedParams.id, 10)
    if(isNaN(postId)){
        return NextResponse.json({error: "invalid post id"}, {status: 404})
    }

    try{
        const post = await prisma.post.findUnique({
            where: {id: postId}
        })

        if(!post){
            return NextResponse.json({error: "post not found"}, {status: 404})
        }

        let body: unknown
        try{
            body = await req.json()
        }catch{
            return NextResponse.json({error: "invalid JSON"}, {status: 400})
        }

        const {content} = (body ?? {}) as Record<string, unknown>
        if (typeof content !== 'string'){
            return NextResponse.json({error: "content is required"}, {status: 400})
        }

        const cleanContent = content.trim()
        if(cleanContent.length < 1 || cleanContent.length > 1000){
            return NextResponse.json({error: "content must be 1-1000 characters"}, {status: 400})
        }

        const comment = await prisma.comment.create({
            data: {
                content: cleanContent,
                postId: postId,
                authorId: payload.userId
            },
            select: {
                id: true,
                content: true,
                createdAt: true,
                postId: true,
                authorId: true,
            }
        })
        return NextResponse.json(comment, {status: 201})
    }catch(err){
        console.error("create comment error: ", err)
        return NextResponse.json({error: "internal error"}, {status: 500})
    }
}