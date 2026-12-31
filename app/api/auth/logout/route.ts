import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(req: Request){
    try{
        const cookieStore = await cookies()
        
        cookieStore.set({
            name: 'token',
            value: '',
            httpOnly: true,
            expires: new Date(0)
        })

        return NextResponse.json({message: "logged out successfully"}, {status: 200})
    }catch(err){
        console.error()
    }
}