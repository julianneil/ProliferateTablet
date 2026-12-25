. "$PSScriptRoot\android-common.ps1"
Push-Location $Repo
try {
    $node = if (Test-Path reports/node/node.exe) { "$Repo\reports\node\node.exe" } else { 'node' }
    Invoke-CheckedCommand $node @('bridge/test/web/run.mjs')
    $tests = @(
        'platformSeams','platformGuiDefaults','liveDemoVsAi','opponentRespondsToAttack',
        'ordersModesSacrificeDiscard','abilityAndFlashOnTheirTurn','splitDamage','floatMana',
        'commanderDecksResolve','commanderMothman','commanderPod','rematchSameServer',
        'cardLookup','deckImport','deckImportFormats','deckFileRoutes','testerServer',
        'triggerIdsTwoGames','concedeEndsGame','sameTriggersBig','squirrelTriggers',
        'swarmTriggers','legendWhichToken','xTargetSpells','blocksWindow','zonesCommander',
        'replacementCounters','multiBlock','playOpponentsExile','concedeMidStackFour',
        'chainAbility','chainTax','chainXSpell','chainUndo','memoryUndoCap',
        'bignumTempBoost','bignumGrowth','bignumOrdinary','bignumMath'
    )
    $original = $env:JAVA_TOOL_OPTIONS
    try {
        $env:JAVA_TOOL_OPTIONS = "$original -Dproliferate.online=off -Dproliferate.forgeGui=headless"
        Invoke-CheckedCommand java (@('bridge/Launcher.java','test') + $tests)
    } finally {
        $env:JAVA_TOOL_OPTIONS = $original
    }
} finally {
    Pop-Location
}
