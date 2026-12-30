import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import {prisma} from "../../../../lib/prisma"

export async function DELETE(req: Request, {params}: {params: Promise<{id: string}>}){
    try{
        const user = await getAuthUser()
        if(!user){
            return NextResponse.json({error: "unauthorized - missing token"}, {status: 401})
        }

        const rawId = await params
        const commentId = parseInt(rawId.id, 10)

        if(isNaN(commentId)){
            return NextResponse.json({error: "invalid comment id"}, {status: 400})
        }

        const comment = await prisma.comment.findUnique({
            where: {id: commentId},
            include: {
                post: {select: {authorId: true}}
            }
        })

        if(!comment){
            return NextResponse.json({error: "comment not found"}, {status: 404})
        }

        const isCommentAuthor = comment.authorId === user.userId
        const isPostOwner = comment.post.authorId === user.userId
        const isAdmin = user.role === "Admin"

        if(!isCommentAuthor && !isPostOwner && !isAdmin){
            return NextResponse.json({error: "forbidden"}, {status: 403})
        }

        const deleteComment = await prisma.comment.delete({
            where: {id: commentId}
        })

        return NextResponse.json({message: "delete comment successfully"}, {status: 200})

    }catch(err){
        console.error("cannot delete comment: ",err)
        return NextResponse.json({error: "internal error"}, {status: 500})
    }
}