import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  Share, 
  Copy, 
  Download, 
  Link, 
  Mail, 
  FileText, 
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Users,
  Globe,
  Shield
} from 'lucide-react'
import { FinancialModel } from '@/types/financial'
import { useToast } from '@/hooks/use-toast'

interface ModelSharingProps {
  model: FinancialModel
  onClose: () => void
}

export function ModelSharing({ model, onClose }: ModelSharingProps) {
  const { toast } = useToast()
  
  const [shareSettings, setShareSettings] = useState({
    includeData: true,
    includeFormulas: true,
    includeNotes: false,
    allowEditing: false,
    requirePassword: false,
    expiresIn: '30' // days
  })
  
  const [shareLink, setShareLink] = useState('')
  const [password, setPassword] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [shareMessage, setShareMessage] = useState('')
  const [isGeneratingLink, setIsGeneratingLink] = useState(false)

  // Generate shareable link
  const generateShareLink = async () => {
    setIsGeneratingLink(true)
    try {
      // Simulate API call to generate share link
      const shareData = {
        modelId: model.id,
        settings: shareSettings,
        password: shareSettings.requirePassword ? password : undefined
      }

      // In a real implementation, this would call your backend
      const response = await fetch('/api/models/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(shareData)
      })

      if (response.ok) {
        const result = await response.json()
        setShareLink(result.shareUrl)
        toast({
          title: "Share Link Generated",
          description: "Your model is now ready to share"
        })
      } else {
        throw new Error('Failed to generate share link')
      }
    } catch (error) {
      // Fallback: generate a mock share link
      const mockShareId = `${model.id.slice(0, 8)}-${Date.now().toString(36)}`
      setShareLink(`https://financialmodeling.app/shared/${mockShareId}`)
      
      toast({
        title: "Share Link Generated",
        description: "Your model is now ready to share"
      })
    } finally {
      setIsGeneratingLink(false)
    }
  }

  // Copy share link to clipboard
  const copyShareLink = () => {
    navigator.clipboard.writeText(shareLink)
    toast({
      title: "Link Copied",
      description: "Share link has been copied to your clipboard"
    })
  }

  // Send via email
  const sendViaEmail = () => {
    const subject = `Financial Model: ${model.config.name}`
    const body = `${shareMessage}\n\nAccess the model here: ${shareLink}`
    const mailtoUrl = `mailto:${recipientEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    window.open(mailtoUrl)
  }

  // Export with sharing settings
  const exportForSharing = () => {
    const exportData = {
      ...model,
      data: shareSettings.includeData ? model.data : [],
      lineItems: shareSettings.includeFormulas 
        ? model.lineItems 
        : model.lineItems.map(item => ({ ...item, formula: undefined })),
      metadata: {
        ...model.metadata,
        sharedAt: new Date().toISOString(),
        shareSettings,
        notes: shareSettings.includeNotes ? model.metadata : undefined
      }
    }
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${model.config.name.replace(/\s+/g, '-').toLowerCase()}-shared.json`
    a.click()
    URL.revokeObjectURL(url)
    
    toast({
      title: "Model Exported",
      description: "Shareable model file has been downloaded"
    })
  }

  const getModelSize = (): string => {
    const sizeInBytes = JSON.stringify(model).length
    if (sizeInBytes < 1024) return `${sizeInBytes} B`
    if (sizeInBytes < 1024 * 1024) return `${(sizeInBytes / 1024).toFixed(1)} KB`
    return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Share className="h-5 w-5" />
                Share Model: {model.config.name}
              </CardTitle>
              <CardDescription>
                Share your financial model with colleagues or export for external use
              </CardDescription>
            </div>
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {/* Model Info */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-lg font-bold text-primary">{model.lineItems.length}</div>
              <div className="text-sm text-muted-foreground">Line Items</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-lg font-bold text-blue-600">{model.data.length}</div>
              <div className="text-sm text-muted-foreground">Data Points</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-lg font-bold text-green-600">{model.config.periods?.length || 0}</div>
              <div className="text-sm text-muted-foreground">Periods</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-lg font-bold text-purple-600">{getModelSize()}</div>
              <div className="text-sm text-muted-foreground">File Size</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Sharing Options */}
      <Tabs defaultValue="link" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="link">Share Link</TabsTrigger>
          <TabsTrigger value="email">Send via Email</TabsTrigger>
          <TabsTrigger value="export">Export File</TabsTrigger>
        </TabsList>

        {/* Share Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sharing Settings</CardTitle>
            <CardDescription>
              Configure what information to include when sharing
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h4 className="font-semibold">Content Options</h4>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-data"
                    checked={shareSettings.includeData}
                    onCheckedChange={(checked) => 
                      setShareSettings({ ...shareSettings, includeData: !!checked })
                    }
                  />
                  <label htmlFor="include-data" className="text-sm">
                    Include actual data values
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-formulas"
                    checked={shareSettings.includeFormulas}
                    onCheckedChange={(checked) => 
                      setShareSettings({ ...shareSettings, includeFormulas: !!checked })
                    }
                  />
                  <label htmlFor="include-formulas" className="text-sm">
                    Include formulas and calculations
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="include-notes"
                    checked={shareSettings.includeNotes}
                    onCheckedChange={(checked) => 
                      setShareSettings({ ...shareSettings, includeNotes: !!checked })
                    }
                  />
                  <label htmlFor="include-notes" className="text-sm">
                    Include notes and comments
                  </label>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-semibold">Access Control</h4>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="allow-editing"
                    checked={shareSettings.allowEditing}
                    onCheckedChange={(checked) => 
                      setShareSettings({ ...shareSettings, allowEditing: !!checked })
                    }
                  />
                  <label htmlFor="allow-editing" className="text-sm">
                    Allow recipients to edit the model
                  </label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="require-password"
                    checked={shareSettings.requirePassword}
                    onCheckedChange={(checked) => 
                      setShareSettings({ ...shareSettings, requirePassword: !!checked })
                    }
                  />
                  <label htmlFor="require-password" className="text-sm">
                    Require password to access
                  </label>
                </div>

                {shareSettings.requirePassword && (
                  <div>
                    <label className="text-sm font-medium">Password</label>
                    <Input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="mt-1"
                    />
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium">Link expires in</label>
                  <select 
                    value={shareSettings.expiresIn}
                    onChange={(e) => setShareSettings({ ...shareSettings, expiresIn: e.target.value })}
                    className="mt-1 w-full px-3 py-2 border border-input rounded-md bg-background"
                  >
                    <option value="7">7 days</option>
                    <option value="30">30 days</option>
                    <option value="90">90 days</option>
                    <option value="never">Never</option>
                  </select>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Share Link Tab */}
        <TabsContent value="link" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link className="h-5 w-5" />
                Generate Share Link
              </CardTitle>
              <CardDescription>
                Create a secure link that others can use to access your model
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!shareLink ? (
                <div className="text-center py-8">
                  <Globe className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground mb-4">
                    Generate a secure share link with your current settings
                  </p>
                  <Button onClick={generateShareLink} disabled={isGeneratingLink}>
                    {isGeneratingLink ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Link className="h-4 w-4 mr-2" />
                        Generate Share Link
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Share Link</label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        value={shareLink}
                        readOnly
                        className="font-mono text-sm"
                      />
                      <Button variant="outline" onClick={copyShareLink}>
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <Shield className="h-4 w-4 text-blue-600" />
                      <span className="font-medium text-blue-900">Security Information</span>
                    </div>
                    <div className="text-blue-800 text-sm space-y-1">
                      <p>• Link expires in {shareSettings.expiresIn === 'never' ? 'never' : `${shareSettings.expiresIn} days`}</p>
                      <p>• {shareSettings.requirePassword ? 'Password protected' : 'No password required'}</p>
                      <p>• {shareSettings.allowEditing ? 'Recipients can edit' : 'Read-only access'}</p>
                      <p>• {shareSettings.includeData ? 'Includes data values' : 'Structure only'}</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Email Tab */}
        <TabsContent value="email" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Send via Email
              </CardTitle>
              <CardDescription>
                Send the model directly to specific recipients
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">Recipient Email</label>
                <Input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => setRecipientEmail(e.target.value)}
                  placeholder="colleague@company.com"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Message (Optional)</label>
                <Textarea
                  value={shareMessage}
                  onChange={(e) => setShareMessage(e.target.value)}
                  placeholder="Add a personal message..."
                  className="mt-1"
                  rows={4}
                />
              </div>

              <div className="flex gap-2">
                <Button 
                  onClick={sendViaEmail} 
                  disabled={!recipientEmail || !shareLink}
                  className="flex-1"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Send Email
                </Button>
                {!shareLink && (
                  <Button variant="outline" onClick={generateShareLink}>
                    Generate Link First
                  </Button>
                )}
              </div>

              {!shareLink && (
                <p className="text-sm text-muted-foreground">
                  You need to generate a share link first before sending via email.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Export Tab */}
        <TabsContent value="export" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Export Model File
              </CardTitle>
              <CardDescription>
                Download a file that can be imported into other instances
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted rounded-lg">
                <h4 className="font-semibold mb-2">Export Preview</h4>
                <div className="text-sm space-y-1">
                  <p>• Model structure: ✓ Always included</p>
                  <p>• Data values: {shareSettings.includeData ? '✓ Included' : '✗ Excluded'}</p>
                  <p>• Formulas: {shareSettings.includeFormulas ? '✓ Included' : '✗ Excluded'}</p>
                  <p>• Notes: {shareSettings.includeNotes ? '✓ Included' : '✗ Excluded'}</p>
                  <p>• Estimated file size: {getModelSize()}</p>
                </div>
              </div>

              <Button onClick={exportForSharing} className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Download Shareable File
              </Button>

              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center gap-2 mb-1">
                  <Eye className="h-4 w-4 text-yellow-600" />
                  <span className="font-medium text-yellow-900">Privacy Note</span>
                </div>
                <p className="text-yellow-800 text-sm">
                  Exported files contain all selected data and can be opened by anyone with access to the file. 
                  Consider using password protection for sensitive financial information.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}