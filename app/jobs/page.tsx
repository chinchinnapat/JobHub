import {Suspense} from 'react'
import {connection} from 'next/server'
import {prisma} from '../../lib/prisma'

async function JobList(){
    await connection()
    const jobs = await prisma.job.findMany({orderBy: {createdAt: 'desc'}})

    return(
        <>
            <ul>
                {jobs.map((job) => (
                    <div className='box'>
                        <h1 className='jobId'>{job.id}</h1>
                        <p className='jobCompany'>{job.company}</p>
                        <a href={job.url} target='_blank' rel='noopener noreferrer'>{job.url}</a>
                    </div>
                ))}
            </ul>
        </>
    )
}

export default function JobsPage(){
    return(
        <>
            <main>
                <h1>งานจาก Remotive</h1>
                <Suspense fallback={<p>กำลังโหลด...</p>}>
                    <JobList/>
                </Suspense>
            </main>
        </>
    )
}