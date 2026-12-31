import { getAuthUser } from "@/lib/auth";
import { NextResponse } from "next/server";
import {prisma} from "@/lib/prisma"

export async function GET(){
    try{
        const user = await getAuthUser()
        if(!user) return NextResponse.json({error: "unauthorized"}, {status: 401})

        const getUser = await prisma.user.findUnique({
            where: {id: user.userId},
            select: {name: true, email: true, role: true}
        })

        if(!getUser) return NextResponse.json({error: "user not found"}, {status: 404})

        return NextResponse.json(getUser, {status :200})
    }catch(err){
        console.error("cannot find information: ", err)
        return NextResponse.json({error: "internal error"}, {status: 500})
    }
}