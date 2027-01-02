import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import {prisma} from "@/lib/prisma"

export type AuthUser = {userId: number, role: string}

export const getJwtSecret = () =>{
    const secret = process.env.JWT_SECRET
    if(!secret) throw new Error("JWT_SECRET is nott defiend")
    return new TextEncoder().encode(secret)
}

export async function getAuthUser(): Promise<AuthUser | null>{
    const token = (await cookies()).get("token")?.value
    if(!token){
        return null
    }

    try{
        const {payload} = await jwtVerify(token, getJwtSecret())
        if (typeof payload.userId !== "number" || typeof payload.role !== "string") return null

        const dbUser = await prisma.user.findUnique({
            where: {id: payload.userId},
            select: {id: true, role: true, tokenVersion: true}
        })
        if(!dbUser || payload.tokenVersion != dbUser.tokenVersion) return null

        return {userId: dbUser.id, role: dbUser.role,}
    }catch{
        return null
    }

}