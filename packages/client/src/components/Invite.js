// Invite card: QR code to scan with a phone camera plus a share / copy-link button.

import { useState } from 'react'
import { Box, Button, Card, Stack, Typography } from '@mui/material'
import IosShareIcon from '@mui/icons-material/IosShare'
import QRCodeSVG from 'qrcode.react'
import { tokens } from '../theme'

export default function Invite({ joinSessionLink, title = 'Invite your cooks' }) {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Cook with me on Flow Recipe', url: joinSessionLink })
        return
      }
    } catch (e) {
      // share sheet dismissed or unavailable: fall back to copying
    }
    try {
      await navigator.clipboard.writeText(joinSessionLink)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch (e) {
      // clipboard unavailable
    }
  }
  return (
    <Card sx={{ p: 2 }} component="section" aria-label={title}>
      <Stack direction="row" spacing={2} alignItems="center">
        <Box sx={{ flex: 'none', p: 1, bgcolor: '#fff', borderRadius: 2, lineHeight: 0 }}>
          <QRCodeSVG value={joinSessionLink} size={116} fgColor={tokens.ink} bgColor="#FFFFFF" aria-label="QR code for the join link" role="img" />
        </Box>
        <Stack spacing={1.25} sx={{ minWidth: 0 }}>
          <Typography variant="h6" component="h2">
            {title}
          </Typography>
          <Typography sx={{ fontSize: 15, lineHeight: 1.4, color: tokens.inkSoft }}>Scan with a phone camera, or send the link.</Typography>
          <Button variant="contained" color="secondary" startIcon={<IosShareIcon />} onClick={share}>
            {copied ? 'Link copied!' : 'Share link'}
          </Button>
        </Stack>
      </Stack>
    </Card>
  )
}
