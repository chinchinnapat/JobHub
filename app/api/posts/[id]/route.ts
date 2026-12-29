import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import {prisma} from '../../../../lib/prisma'

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET
    if(!secret) throw new Error("JWT_SECRET is not defined")
    return new TextEncoder().encode(secret)
}

export async function DELETE(req: Request, {params}: {params: Promise<{id: string}>}){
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

    const resolvedParams = await params
    const postId = parseInt(resolvedParams.id, 10)
    if(isNaN(postId)){
        return NextResponse.json({error: "invalid post id"}, {status: 400})
    }

    try{
        const post = await prisma.post.findUnique({
            where: {id: postId}
        })

        if(!post){
            return NextResponse.json({error: "post not found"}, {status: 404})
        }

        const isOwner = post.authorId === payload.userId
        const isAdmin = payload.role === 'ADMIN'

        if(!isOwner && !isAdmin){
            return NextResponse.json({error: "forbidden - you are not owner"}, {status: 403})
        }

        await prisma.post.delete({
            where: {id: postId}
        })

        return NextResponse.json({message: "post deleted successfully"}, {status: 200})

    }catch(err){
        console.error('Delete post error: ', err)
        return NextResponse.json({error: 'internal error'}, {status: 500})
    }
}