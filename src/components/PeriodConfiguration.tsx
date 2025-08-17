import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Plus, Trash2, Calendar, Info } from 'lucide-react'
import { TimePeriod } from '@/types/financial'

interface PeriodConfigurationProps {
  periods: TimePeriod[]
  onPeriodsChange: (periods: TimePeriod[]) => void
  timePeriodType: 'YoY' | 'MoM' | 'QoQ' | 'WoW'
}

export function PeriodConfiguration({ periods, onPeriodsChange, timePeriodType }: PeriodConfigurationProps) {
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)

  const addPeriod = () => {
    const newPeriod: TimePeriod = {
      id: `period_${Date.now()}`,
      label: `New Period ${periods.length + 1}`,
      startDate: new Date(),
      endDate: new Date(),
      type: 'forecast',
      sortOrder: periods.length + 1
    }
    onPeriodsChange([...periods, newPeriod])
  }

  const removePeriod = (index: number) => {
    const updatedPeriods = periods.filter((_, i) => i !== index)
    onPeriodsChange(updatedPeriods)
  }

  const updatePeriod = (index: number, field: keyof TimePeriod, value: any) => {
    const updatedPeriods = [...periods]
    updatedPeriods[index] = { ...updatedPeriods[index], [field]: value }
    onPeriodsChange(updatedPeriods)
  }

  const generateStandardPeriods = () => {
    const now = new Date()
    const standardPeriods: TimePeriod[] = []

    const counts = {
      'YoY': 3,
      'QoQ': 8,
      'MoM': 12,
      'WoW': 26
    }

    const count = counts[timePeriodType] || 4

    for (let i = 0; i < count; i++) {
      let startDate: Date
      let endDate: Date
      let label: string

      switch (timePeriodType) {
        case 'YoY':
          startDate = new Date(now.getFullYear() - (count - 1 - i), 0, 1)
          endDate = new Date(now.getFullYear() - (count - 1 - i), 11, 31)
          label = `${now.getFullYear() - (count - 1 - i)}`
          break
        case 'QoQ':
          const quarterOffset = count - 1 - i
          const targetQuarter = Math.floor(now.getMonth() / 3) - quarterOffset
          const year = now.getFullYear() + Math.floor(targetQuarter / 4)
          const q = ((targetQuarter % 4) + 4) % 4
          startDate = new Date(year, q * 3, 1)
          endDate = new Date(year, q * 3 + 3, 0)
          label = `${year} Q${q + 1}`
          break
        case 'MoM':
          const monthOffset = count - 1 - i
          startDate = new Date(now.getFullYear(), now.getMonth() - monthOffset, 1)
          endDate = new Date(now.getFullYear(), now.getMonth() - monthOffset + 1, 0)
          label = startDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short' })
          break
        case 'WoW':
          const weekOffset = count - 1 - i
          const weekStart = new Date(now)
          weekStart.setDate(now.getDate() - (now.getDay() + 7 * weekOffset))
          startDate = new Date(weekStart)
          endDate = new Date(weekStart)
          endDate.setDate(weekStart.getDate() + 6)
          label = `Week of ${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
          break
        default:
          startDate = new Date()
          endDate = new Date()
          label = `Period ${i + 1}`
      }

      standardPeriods.push({
        id: `period_${i}`,
        label,
        startDate,
        endDate,
        type: i < Math.floor(count * 0.7) ? 'actual' : 'forecast', // 70% actual, 30% forecast
        sortOrder: i + 1
      })
    }

    onPeriodsChange(standardPeriods)
  }

  const handleDragStart = (index: number) => {
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault()
    
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null)
      return
    }

    const updatedPeriods = [...periods]
    const draggedPeriod = updatedPeriods[draggedIndex]
    
    // Remove dragged item
    updatedPeriods.splice(draggedIndex, 1)
    
    // Insert at new position
    updatedPeriods.splice(dropIndex, 0, draggedPeriod)
    
    // Update sort orders
    updatedPeriods.forEach((period, index) => {
      period.sortOrder = index + 1
    })

    onPeriodsChange(updatedPeriods)
    setDraggedIndex(null)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Time Periods Configuration
            </CardTitle>
            <CardDescription>
              Configure the time periods for your {timePeriodType} analysis
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={generateStandardPeriods}>
              Generate Standard Periods
            </Button>
            <Button variant="outline" size="sm" onClick={addPeriod}>
              <Plus className="h-4 w-4 mr-1" />
              Add Period
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {periods.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No periods configured yet</p>
            <p className="text-sm">Click "Generate Standard Periods" to get started</p>
          </div>
        ) : (
          <div className="space-y-3">
            {periods.map((period, index) => (
              <Card
                key={period.id}
                className={`transition-all ${
                  draggedIndex === index ? 'opacity-50' : 'hover:shadow-md'
                }`}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, index)}
              >
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                    <div className="flex items-center gap-2">
                      <div className="cursor-move text-muted-foreground">
                        ⋮⋮
                      </div>
                      <Badge variant="outline" className="text-xs">
                        #{period.sortOrder}
                      </Badge>
                    </div>

                    <div>
                      <Label className="text-xs text-muted-foreground">Period Label</Label>
                      <Input
                        value={period.label}
                        onChange={(e) => updatePeriod(index, 'label', e.target.value)}
                        className="mt-1"
                        placeholder="Period name"
                      />
                    </div>

                    <div>
                      <Label className="text-xs text-muted-foreground">Start Date</Label>
                      <Input
                        type="date"
                        value={period.startDate.toISOString().split('T')[0]}
                        onChange={(e) => updatePeriod(index, 'startDate', new Date(e.target.value))}
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label className="text-xs text-muted-foreground">End Date</Label>
                      <Input
                        type="date"
                        value={period.endDate.toISOString().split('T')[0]}
                        onChange={(e) => updatePeriod(index, 'endDate', new Date(e.target.value))}
                        className="mt-1"
                      />
                    </div>

                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <Label className="text-xs text-muted-foreground">Type</Label>
                        <Select
                          value={period.type}
                          onValueChange={(value: 'forecast' | 'actual') => 
                            updatePeriod(index, 'type', value)
                          }
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="actual">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-green-500 rounded-full" />
                                Actual
                              </div>
                            </SelectItem>
                            <SelectItem value="forecast">
                              <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-blue-500 rounded-full" />
                                Forecast
                              </div>
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePeriod(index)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Validation warnings */}
                  {period.startDate >= period.endDate && (
                    <div className="mt-2 p-2 bg-destructive/10 border border-destructive/20 rounded text-sm text-destructive">
                      <Info className="h-3 w-3 inline mr-1" />
                      Start date must be before end date
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {periods.length > 0 && (
          <div className="p-4 bg-muted rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Info className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm font-medium">Period Summary</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Total Periods:</span>
                <p className="font-medium">{periods.length}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Actual:</span>
                <p className="font-medium text-green-600">
                  {periods.filter(p => p.type === 'actual').length}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Forecast:</span>
                <p className="font-medium text-blue-600">
                  {periods.filter(p => p.type === 'forecast').length}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">Date Range:</span>
                <p className="font-medium text-xs">
                  {periods.length > 0 && (
                    <>
                      {periods[0]?.startDate.toLocaleDateString()} - {' '}
                      {periods[periods.length - 1]?.endDate.toLocaleDateString()}
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}