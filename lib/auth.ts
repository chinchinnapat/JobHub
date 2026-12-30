import { cookies } from "next/headers";
import { jwtVerify } from "jose";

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
        const {payload} = await jwtVerify(token, getJwtSecret)
        if (typeof payload.userId !== "number" || typeof payload.role !== "string") return null
        return {userId: payload.userId, role: payload.role}
    }catch{
        return null
    }

}