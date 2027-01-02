import { NextResponse } from "next/server";
import { getAuthUser } from "@/lib/auth";
import {prisma} from "@/lib/prisma"
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";

export async function PATCH(req: Request){
    try{
        const user = await getAuthUser()
        if(!user) return NextResponse.json({error: "unauthorized - missing token"}, {status: 401})

        const body = await req.json()
        const {oldPassword, newPassword} = (body ?? {}) as Record<string, unknown>
        if((oldPassword === undefined || newPassword === undefined) || (oldPassword !== "string" || newPassword !== "string")){
            return NextResponse.json({error: "missing fields"}, {status: 400})
        }

        if(newPassword.length < 8){
            return NextResponse.json({error: "password too short"}, {status: 400})
        }

        if(newPassword == oldPassword) return NextResponse.json({error: "new password must differ"}, {status: 400})

        const dbUser = await prisma.user.findUnique({
            where: {id: user.userId},
            select: {passwordHash: true}
        })

        if(!dbUser) return NextResponse.json({error: "cannot found password"},{status: 404})

        const ok = await bcrypt.compare(oldPassword, dbUser.passwordHash)
        if(!ok) {
            return NextResponse.json({error: "old password incorrect"}, {status: 400})
        }

        const newHash = await bcrypt.hash(newPassword, 12)

        const updatePassword = await prisma.user.update({
            where: {id: user.userId},
            data: {passwordHash: newHash, tokenVersion: {increment: 1}}
        })

        const cookieStore = await cookies()

        cookieStore.set({
            name: "token",
            value: "",
            httpOnly: true,
            expires: new Date(0)
        }) 

        return NextResponse.json({message: "password changed, please login again"}, {status: 200})
    }catch(err){
        console.error("cannot changed password: ", err)
        return NextResponse.json({error: "internal error"}, {status: 500})
    }
}