import { useState } from "react"
import { Check, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleCopy}
      aria-label={copied ? "Copied" : "Copy to clipboard"}
      className="min-w-[44px]"
    >
      {copied ? (
        <>
          <Check className="mr-1 h-4 w-4 text-success" />
          Copied!
        </>
      ) : (
        <>
          <Copy className="mr-1 h-4 w-4" />
          Copy
        </>
      )}
    </Button>
  )
}
