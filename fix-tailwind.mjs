import { readFileSync, writeFileSync } from 'node:fs'

const replacements = {
  'lg:pt-[24px]': 'lg:pt-6',
  'xl:px-[18px]': 'xl:px-4.5',
  'sm:p-[18px]': 'sm:p-4.5',
  'mt-[45px]': 'mt-11.25',
  'min-h-[67px]': 'min-h-16.75',
  'max-w-[1420px]': 'max-w-355',
  'max-w-[620px]': 'max-w-155',
  'rounded-[24px]': 'rounded-3xl',
  'top-[21px]': 'top-5.25',
  'h-[136px]': 'h-34',
  'min-w-[5rem]': 'min-w-20',
  'min-w-[4rem]': 'min-w-16',
  '[overflow-wrap:anywhere]': 'wrap-anywhere',
  'break-words': 'wrap-break-word',
  '!font-bold': 'font-bold!',
  '!bg-[#87264c]': 'bg-[#87264c]!',
  '!px-3': 'px-3!',
  '!w-auto': 'w-auto!',
}

for (const file of ['src/App.tsx', 'src/activity-dialog.tsx', 'src/ui.tsx', 'src/views.tsx']) {
  let code = readFileSync(file, 'utf8')
  for (const [before, after] of Object.entries(replacements)) code = code.replaceAll(before, after)
  writeFileSync(file, code)
  console.log(`Corrigé : ${file}`)
}