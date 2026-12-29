import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import {prisma} from '../../../../lib/prisma'

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET
    if(!secret) throw new Error("JWT_SECRET is not defined")
    return new TextEncoder().encode(secret)
}

export async function GET(req: Request, {params}: {params: Promise<{id: string}>}){
    try{
        const resolvedParams = await params
        const postId = parseInt(resolvedParams.id, 10)

        if(isNaN(postId)){
            return NextResponse.json({error: "invalid post id"}, {status: 400})
        }

        const post = await prisma.post.findUnique({
            where: {id: postId},
            include: {
                author: {select:{name: true, email: true}},
                comments: {
                    include: {
                        author: {select:{name: true}}
                    },
                    orderBy: {createdAt: 'desc'}
                },
            }
    })

        if(!post){
            return NextResponse.json({error: "post not found"}, {status: 404})
        }

        return NextResponse.json(post, {status: 200})
        
    }catch(err){
        console.error("get post error: ", err)
        return NextResponse.json({error: 'internal error'}, {status: 500})
    }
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

export async function PATCH(req: Request, {params}: {params: Promise<{id: string}>}){
    try{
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
            return NextResponse.json({error: "unauthorized - invalid token"}, {status: 401})
        }

        const resolvedParams = await params
        const postId = parseInt(resolvedParams.id)
        
        if(isNaN(postId)){
            return NextResponse.json({error: "invalid post id"}, {status: 400})
        }

        const existingPost = await prisma.post.findUnique({
            where: {id: postId}
        })

        if(!existingPost){
            return NextResponse.json({error: "post not found"}, {status: 404})
        }

        const isAuthor = (existingPost.authorId === payload.userId)
        const isAdmin = (payload.role === "ADMIN")

        if(!isAuthor && !isAdmin){
            return NextResponse.json({error: "forbidden - you can only edit your own post"}, {status: 403})
        }

        const body = await req.json()
        const {title, content} = (body ?? {}) as Record<string, unknown>
        
        const updateData: {title?: string, content?: string} = {}

        if(title === undefined && content === undefined){
            return NextResponse.json({error: "nothing to update"}, {status: 400})
        }

        if(title !== undefined){
            if (typeof title !== "string"){
                return NextResponse.json({error: "title must be string"}, {status: 400})
            }

            const cleanTitle = title.trim()
            if(cleanTitle.length < 1 || cleanTitle.length > 200){
                return NextResponse.json({error: "title must be 1-200 characters"}, {status: 400})
            }

            updateData.title = cleanTitle
        }

        if(content !== undefined){
            if(typeof content !== "string"){
                return NextResponse.json({error: "content must be string"}, {status: 400})
            }

            const cleanContent = content.trim()
            if (cleanContent.length < 1 || cleanContent.length > 5000){
                return NextResponse.json({error: "content must be 1-5000 characters"}, {status: 400})
            }

            updateData.content = cleanContent
        }

        const updatePost = await prisma.post.update({
            where: {id: postId},
            data: updateData
        })

        return NextResponse.json(updatePost, {status: 200})
        
    }catch(err){
        console.error("update post error: ",err)
        return NextResponse.json({error: "internal error"}, {status: 500})
    }
}