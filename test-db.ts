import 'dotenv/config'
import { error } from 'console'
import {prisma} from './lib/prisma'

async function main(){
    const count = await prisma.job.count()
    console.log(`จำนวนงานใน DB ตอนนี้: ${count} งาน`)
}

main()
    .catch((error) => {
        console.dir(error, {depth: null})
        process.exitCode = 1
    })
    .finally(() => prisma.$disconnect())