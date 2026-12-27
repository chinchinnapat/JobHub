import {prisma} from '../../../../lib/prisma'

export async function POST(){
    const res = await fetch('https://remotive.com/api/remote-jobs?limit=2')
    if(!res.ok){
        return Response.json({error: 'fetch failed'}, {status: 502})
    }
    const data = await res.json()
    for (const job of data.jobs){
        await prisma.job.upsert({
            where: {source_externalID: {source: "remotive", externalID: String(job.id)}},
            update: {
                title: job.title,
                description: job.description},
            create: {
                source: "remotive",
                externalID: String(job.id),
                title: String(job.title),
                company: String(job.company_name),
                location: job.candidate_required_location,
                url: String(job.url),
                description: job.description,
            }
        })
    }
    return Response.json({received: data.jobs.length})
}