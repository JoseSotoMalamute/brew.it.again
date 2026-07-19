import React from 'react'
import type { ShareTemplateProps } from '../types'

export const TerminalLight: React.FC<ShareTemplateProps> = ({ data, visibleFields }) => {
  return (
    <div className="w-full h-full bg-[#FAFAF7] text-[#151515] font-mono flex flex-col p-12 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-[#151515]" />

      <header className="mb-12 pt-4">
        <p className="text-xl text-[#72736D] mb-4">// brew.it.again()_export</p>

        {visibleFields.recipeName && (
          <div className="mb-4">
            <span className="text-[#8A5A35]">const</span> <span className="text-[#151515] font-bold">recipe</span> = <span className="text-[#48624D]">"{data.recipeName || data.title}"</span>;
          </div>
        )}

        {visibleFields.versionChanges && data.versionName && (
          <div className="mb-4">
            <span className="text-[#8A5A35]">recipe</span>.version = <span className="text-[#48624D]">"{data.versionName}"</span>;
          </div>
        )}
      </header>

      <main className="flex-1 text-2xl leading-relaxed space-y-4">
        {visibleFields.coffee && data.coffee && (
          <div className="mb-8">
            <p className="text-[#72736D] text-lg mb-2">// beans</p>
            <div><span className="text-[#8A5A35]">coffee</span>.name = <span className="text-[#48624D]">"{data.coffee.name}"</span>;</div>
            {data.coffee.roaster && (
              <div><span className="text-[#8A5A35]">coffee</span>.roaster = <span className="text-[#48624D]">"{data.coffee.roaster}"</span>;</div>
            )}
            {data.coffee.origin && (
              <div><span className="text-[#8A5A35]">coffee</span>.origin = <span className="text-[#48624D]">"{data.coffee.origin}"</span>;</div>
            )}
            {data.coffee.process && (
              <div><span className="text-[#8A5A35]">coffee</span>.process = <span className="text-[#48624D]">"{data.coffee.process}"</span>;</div>
            )}
          </div>
        )}

        {visibleFields.method && data.method && (
          <div className="mb-8">
            <p className="text-[#72736D] text-lg mb-2">// method</p>
            <div><span className="text-[#8A5A35]">method</span> = <span className="text-[#48624D]">"{data.method}"</span>;</div>
          </div>
        )}

        {visibleFields.parameters && data.parameters && (
          <div className="mb-8">
            <p className="text-[#72736D] text-lg mb-2">// params</p>
            {data.parameters.doseG && data.parameters.waterG && (
              <div><span className="text-[#8A5A35]">params</span>.ratio = <span className="text-[#48624D]">"{data.parameters.doseG}g : {data.parameters.waterG}g"</span>;</div>
            )}
            {data.parameters.temperatureC && (
              <div><span className="text-[#8A5A35]">params</span>.temp = <span className="text-[#151515]">{data.parameters.temperatureC}</span>;</div>
            )}
            {data.parameters.brewTime && (
              <div><span className="text-[#8A5A35]">params</span>.time = <span className="text-[#48624D]">"{data.parameters.brewTime}"</span>;</div>
            )}
            {data.parameters.grind && (
              <div><span className="text-[#8A5A35]">params</span>.grind = <span className="text-[#48624D]">"{data.parameters.grind}"</span>;</div>
            )}
          </div>
        )}

        {visibleFields.equipment && data.equipment && (
          <div className="mb-8">
            <p className="text-[#72736D] text-lg mb-2">// gear</p>
            {data.equipment.grinder && (
              <div><span className="text-[#8A5A35]">gear</span>.grinder = <span className="text-[#48624D]">"{data.equipment.grinder}"</span>;</div>
            )}
            {data.equipment.filter && (
              <div><span className="text-[#8A5A35]">gear</span>.filter = <span className="text-[#48624D]">"{data.equipment.filter}"</span>;</div>
            )}
          </div>
        )}
      </main>

      <footer className="mt-auto border-t border-[#E7E4DC] pt-8">
        <div className="text-[#72736D] mb-4">
          while (!perfect) {'{'} <br/>
          &nbsp;&nbsp;brew.it.again();<br/>
          {'}'}
        </div>
        <div className="text-right">
          {visibleFields.attribution && data.attribution?.originalAuthor && (
            <p className="text-sm">
              <span className="text-[#8A5A35]">author</span> = <span className="text-[#48624D]">"{data.attribution.originalAuthor}"</span>;
            </p>
          )}
        </div>
      </footer>
    </div>
  )
}
