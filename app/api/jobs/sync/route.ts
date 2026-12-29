import { NextResponse } from 'next/server'
import { jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import {prisma} from '../../../../lib/prisma'


const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET
    if(!secret)throw new Error("JWT_SECRET is not defined")
        return new TextEncoder().encode(secret)
}

export async function POST(req: Request){
    const cookieStore = await cookies()
    const tokenCookie = cookieStore.get('token')

    if(!tokenCookie){
        return NextResponse.json({error: "unauthorized - missing token"}, {status: 401})
    }

    let payload: any
    try{
        const verified = await jwtVerify(tokenCookie.value, getJwtSecret())
        payload = verified.payload
    }catch(err){
        return NextResponse.json({error: 'unauthorized - invalid token'}, {status: 401})
    }

    if(payload.role !== 'ADMIN'){
        return NextResponse.json({error: 'forbidden - admin only'}, {status: 403})
    }

    try{
        const res = await fetch("https://remotive.com/api/remote-jobs?limit=2")
        if(!res.ok){
            return NextResponse.json({error: 'fetch failed'}, {status: 502})
        }
        const data = await res.json()
        for (const job of data.jobs){
            await prisma.job.upsert({
                where: {source_externalID: {source: "Remotive", externalID: String(job.id)}},
                update: {
                    title: job.title,
                    description: job.description
                },
                create: {
                    source: "Remotive",
                    title: String(job.title),
                    externalID: String(job.id),
                    company: String(job.company_name),
                    location: job.candidate_required_location,
                    description: job.description,
                    url: String(job.url),                  
                }
            })
        }
        return NextResponse.json({received: data.jobs.length})
    }catch(err){
        console.error("Sync error:", err)
        return NextResponse.json({error: 'internal error'}, {status:500})
    }
}